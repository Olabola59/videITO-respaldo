import express from "express";
import { 
  searchVideosByLocation, 
  getSearchHistory,
  addComment,
  getComments,
  toggleLike,
  getLikes
} from "../controllers/video.controller.js";
import { verifyToken } from "../middleware/auth.middleware.js";

const router = express.Router();

// Rutas de búsqueda
router.get("/search", verifyToken, searchVideosByLocation);
router.get("/history", verifyToken, getSearchHistory);

// Rutas de comentarios y likes
router.post("/:videoId/comment", verifyToken, addComment);
router.get("/:videoId/comments", verifyToken, getComments);
router.post("/:videoId/like", verifyToken, toggleLike);
router.get("/:videoId/likes", verifyToken, getLikes);

export default router;
