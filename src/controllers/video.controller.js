import axios from "axios";
import dotenv from "dotenv";
import { getLocationFromCoords } from "../utils/location.js";

dotenv.config();

/**
 * Busca videos de YouTube según palabra clave y ubicación del usuario.
 * Ejemplo: /api/videos/search?query=pokemon&lat=19.43&lng=-99.13
 */
export const searchVideosByLocation = async (req, res) => {
  try {
    const { query, lat, lng } = req.query;

    if (!query) return res.status(400).json({ error: "Falta la palabra clave (query)" });
    if (!lat || !lng)
      return res.status(400).json({ error: "Faltan coordenadas (lat, lng)" });

    // 1️⃣ Obtener país desde las coordenadas
    const country = await getLocationFromCoords(lat, lng);
    if (!country)
      return res.status(400).json({ error: "No se pudo determinar la ubicación" });

    console.log(`📍 Usuario está en: ${country}`);

    // 2️⃣ Determinar el código regional de país
    const regionCodeMap = {
      México: "MX",
      Spain: "ES",
      Argentina: "AR",
      Colombia: "CO",
      Chile: "CL",
      Perú: "PE",
      "United States": "US",
    };

    const regionCode = regionCodeMap[country] || "MX"; // Por defecto México

    // 3️⃣ Buscar videos usando la API de YouTube Data v3
    const youtubeUrl = `https://www.googleapis.com/youtube/v3/search`;
    const { data } = await axios.get(youtubeUrl, {
      params: {
        key: process.env.YOUTUBE_API_KEY,
        part: "snippet",
        q: query,
        type: "video",
        regionCode,
        maxResults: 10,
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

    res.json({ region: country, resultados: videos });
  } catch (error) {
    console.error("Error buscando videos:", error.message);
    res.status(500).json({ error: "Error al obtener videos" });
  }
  
};

export const getSearchHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await db.query(
      "SELECT query, region, latitude, longitude, searched_at FROM search_logs WHERE user_id = ? ORDER BY searched_at DESC",
      [userId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Error al obtener historial" });
  }
};

import db from "../config/db.js";

// ✅ Agregar comentario
export const addComment = async (req, res) => {
  const { videoId } = req.params;
  const { comment } = req.body;
  const userId = req.user.id;

  try {
    await db.query("INSERT INTO comments (user_id, video_id, comment) VALUES (?, ?, ?)", [
      userId,
      videoId,
      comment,
    ]);
    res.json({ message: "Comentario agregado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al agregar el comentario" });
  }
};

// ✅ Obtener comentarios de un video
export const getComments = async (req, res) => {
  const { videoId } = req.params;

  try {
    const [rows] = await db.query(
      `SELECT u.username, c.comment, c.created_at
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.video_id = ?
       ORDER BY c.created_at DESC`,
      [videoId]
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener los comentarios" });
  }
};

// ✅ Like / Unlike video
export const toggleLike = async (req, res) => {
  const { videoId } = req.params;
  const userId = req.user.id;

  try {
    // Verificamos si ya existe un like
    const [rows] = await db.query("SELECT * FROM likes WHERE user_id = ? AND video_id = ?", [
      userId,
      videoId,
    ]);

    if (rows.length > 0) {
      // Ya dio like → eliminar
      await db.query("DELETE FROM likes WHERE user_id = ? AND video_id = ?", [userId, videoId]);
      return res.json({ liked: false, message: "Like eliminado" });
    } else {
      // No ha dado like → agregar
      await db.query("INSERT INTO likes (user_id, video_id) VALUES (?, ?)", [userId, videoId]);
      return res.json({ liked: true, message: "Like agregado" });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al procesar el like" });
  }
};

// ✅ Obtener total de likes y si el usuario actual dio like
export const getLikes = async (req, res) => {
  const { videoId } = req.params;
  const userId = req.user.id;

  try {
    const [[{ total_likes }]] = await db.query(
      "SELECT COUNT(*) AS total_likes FROM likes WHERE video_id = ?",
      [videoId]
    );

    const [userLike] = await db.query(
      "SELECT * FROM likes WHERE user_id = ? AND video_id = ?",
      [userId, videoId]
    );

    res.json({
      total_likes,
      user_liked: userLike.length > 0,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener los likes" });
  }
};
