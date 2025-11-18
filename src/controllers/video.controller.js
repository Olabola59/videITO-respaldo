import axios from "axios";
import dotenv from "dotenv";
import db from "../config/db.js";
//import { getLocationFromCoords } from "../utils/location.js";
import { getLocationFromCoords, getCoordsFromPlaceName } from "../utils/location.js";

dotenv.config();

/**
 * Busca videos de YouTube según palabra clave y ubicación del usuario.
 * Ejemplo: /api/videos/search?query=pokemon&lat=19.43&lng=-99.13
 */
export const searchVideosByLocation = async (req, res) => {
  try {
    const { query, lat, lng, place } = req.query;
    const userId = req.user.id;

    if (!query) {
      return res
        .status(400)
        .json({ error: "Falta la palabra clave (query)" });
    }

    let finalLat = lat;
    let finalLng = lng;
    let country = null;
    let displayRegion = null;

    // 🔹 1) Si el usuario envía "place" (Oaxaca, Japón, España, etc.)
    if (place && place.trim() !== "") {
      console.log(`📍 Usando lugar manual: ${place}`);
      const loc = await getCoordsFromPlaceName(place);

      finalLat = loc.lat;
      finalLng = loc.lng;
      country = loc.country;
      displayRegion = place; // lo que verás en el front
    } else {
      // 🔹 2) Si NO hay place, usamos las coordenadas del navegador (como antes)
      if (!lat || !lng) {
        return res.status(400).json({
          error:
            "Faltan coordenadas (lat, lng) o parámetro place para determinar ubicación",
        });
      }

      country = await getLocationFromCoords(lat, lng);
      if (!country) {
        return res
          .status(400)
          .json({ error: "No se pudo determinar la ubicación" });
      }

      displayRegion = country;
      console.log(`📍 Usuario está en: ${country}`);
    }

    // 2️⃣ Determinar el código regional de país
    const regionCodeMap = {
      México: "MX",
      Mexico: "MX",
      Spain: "ES",
      España: "ES",
      Argentina: "AR",
      Colombia: "CO",
      Chile: "CL",
      Perú: "PE",
      Peru: "PE",
      "United States": "US",
      USA: "US",
      Japan: "JP",
      Japón: "JP",
      Japon: "JP",
    };

    const regionCode = regionCodeMap[country] || "MX";

    // 3️⃣ Buscar videos usando la API de YouTube Data v3
    const youtubeUrl = `https://www.googleapis.com/youtube/v3/search`;
    const { data } = await axios.get(youtubeUrl, {
      params: {
        key: process.env.YOUTUBE_API_KEY,
        part: "snippet",
        // 💡 Truco tipo proyecto B: si hay place, lo agregamos al query
        q: place && place.trim() !== "" ? `${query} ${place}` : query,
        type: "video",
        regionCode,
        maxResults: 15,
      },
    });

    const videos = data.items.map((video) => ({
      id: video.id.videoId,
      titulo: video.snippet.title,
      canal: video.snippet.channelTitle,
      publicado: video.snippet.publishedAt,
      miniatura: video.snippet.thumbnails.high.url,
      region: regionCode,
    }));

    // 4️⃣ Guardar en historial - DECIMAL(10,6) para tu BD
    try {
      await db.query(
        "INSERT INTO search_logs (user_id, query, region, latitude, longitude) VALUES (?, ?, ?, ?, ?)",
        [
          userId,
          query,
          displayRegion, // aquí guardamos el país o el place manual
          finalLat ? parseFloat(finalLat).toFixed(6) : null,
          finalLng ? parseFloat(finalLng).toFixed(6) : null,
        ]
      );
      console.log("✅ Búsqueda guardada en historial");
    } catch (historyError) {
      console.error("⚠️ Error guardando historial:", historyError.message);
    }

    // ⬅️ Mantenemos el mismo formato que ya usa tu frontend
    res.json({ region: displayRegion, resultados: videos });
  } catch (error) {
    console.error("Error buscando videos:", error.message);
    res.status(500).json({ error: "Error al obtener videos" });
  }
};


/**
 * Obtener historial de búsquedas del usuario
 */
export const getSearchHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await db.query(
      "SELECT query, region, latitude, longitude, searched_at FROM search_logs WHERE user_id = ? ORDER BY searched_at DESC LIMIT 20",
      [userId]
    );
    res.json(rows);
  } catch (error) {
    console.error("Error obteniendo historial:", error);
    res.status(500).json({ error: "Error al obtener historial" });
  }
};

/**
 * Agregar un comentario a un video
 */
export const addComment = async (req, res) => {
  try {
    const { videoId } = req.params;
    const { comment } = req.body;
    const userId = req.user.id;

    if (!comment || comment.trim().length === 0) {
      return res.status(400).json({ error: "El comentario no puede estar vacío" });
    }

    if (comment.length > 500) {
      return res.status(400).json({ error: "El comentario es demasiado largo (máx. 500 caracteres)" });
    }

    // Orden correcto según tu BD: user_id, video_id, comment
    const [result] = await db.query(
      "INSERT INTO comments (user_id, video_id, comment) VALUES (?, ?, ?)",
      [userId, videoId, comment.trim()]
    );

    res.json({
      success: true,
      message: "Comentario agregado correctamente",
      commentId: result.insertId
    });
  } catch (error) {
    console.error("Error agregando comentario:", error);
    res.status(500).json({ error: "Error al agregar comentario" });
  }
};

/**
 * Obtener comentarios de un video
 */
export const getComments = async (req, res) => {
  try {
    const { videoId } = req.params;

    const [comments] = await db.query(
      `SELECT 
        c.id,
        c.comment,
        c.created_at,
        u.username
       FROM comments c
       INNER JOIN users u ON c.user_id = u.id
       WHERE c.video_id = ?
       ORDER BY c.created_at DESC`,
      [videoId]
    );

    res.json(comments);
  } catch (error) {
    console.error("Error obteniendo comentarios:", error);
    res.status(500).json({ error: "Error al obtener comentarios" });
  }
};

/**
 * Toggle like en un video
 */
export const toggleLike = async (req, res) => {
  try {
    const { videoId } = req.params;
    const userId = req.user.id;

    // Verificar si ya existe un like - UNIQUE KEY es (user_id, video_id) en tu BD
    const [existing] = await db.query(
      "SELECT id FROM likes WHERE user_id = ? AND video_id = ?",
      [userId, videoId]
    );

    if (existing.length > 0) {
      // Eliminar like
      await db.query(
        "DELETE FROM likes WHERE user_id = ? AND video_id = ?",
        [userId, videoId]
      );

      res.json({
        success: true,
        liked: false,
        message: "Like eliminado"
      });
    } else {
      // Agregar like - Orden correcto: user_id, video_id
      await db.query(
        "INSERT INTO likes (user_id, video_id) VALUES (?, ?)",
        [userId, videoId]
      );

      res.json({
        success: true,
        liked: true,
        message: "Like agregado"
      });
    }
  } catch (error) {
    console.error("Error en toggle like:", error);
    res.status(500).json({ error: "Error al procesar like" });
  }
};

/**
 * Obtener likes de un video
 */
export const getLikes = async (req, res) => {
  try {
    const { videoId } = req.params;
    const userId = req.user.id;

    // Contar total de likes
    const [[{ total_likes }]] = await db.query(
      "SELECT COUNT(*) as total_likes FROM likes WHERE video_id = ?",
      [videoId]
    );

    // Verificar si el usuario actual dio like
    const [userLike] = await db.query(
      "SELECT id FROM likes WHERE user_id = ? AND video_id = ?",
      [userId, videoId]
    );

    res.json({
      success: true,
      total_likes: parseInt(total_likes),
      user_liked: userLike.length > 0
    });
  } catch (error) {
    console.error("Error obteniendo likes:", error);
    res.status(500).json({ error: "Error al obtener likes" });
  }
};

