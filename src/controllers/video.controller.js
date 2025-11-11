import axios from "axios";
import dotenv from "dotenv";
import db from "../config/db.js";
import { getLocationFromCoords } from "../utils/location.js";

dotenv.config();

/**
 * Busca videos de YouTube según palabra clave y ubicación del usuario.
 * Ejemplo: /api/videos/search?query=pokemon&lat=19.43&lng=-99.13
 */
export const searchVideosByLocation = async (req, res) => {
  try {
    const { query, lat, lng } = req.query;
    const userId = req.user.id; // Del token JWT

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

    // 4️⃣ GUARDAR EN HISTORIAL (search_logs)
    try {
      await db.query(
        "INSERT INTO search_logs (user_id, query, region, latitude, longitude) VALUES (?, ?, ?, ?, ?)",
        [userId, query, country, parseFloat(lat), parseFloat(lng)]
      );
      console.log("✅ Búsqueda guardada en historial");
    } catch (historyError) {
      console.error("⚠️ Error guardando historial:", historyError.message);
      // No detener la respuesta por error en historial
    }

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
      "SELECT query, region, latitude, longitude, searched_at FROM search_logs WHERE user_id = ? ORDER BY searched_at DESC LIMIT 20",
      [userId]
    );
    res.json(rows);
  } catch (error) {
    console.error("Error obteniendo historial:", error);
    res.status(500).json({ error: "Error al obtener historial" });
  }
};

