// src/routes/youtubeLocation.routes.js
import { Router } from 'express';
import { searchVideosByLocationName } from '../controllers/youtubeLocation.controller.js';
import { protect } from '../middlewares/auth.middleware.js'; // si ya usas JWT

const router = Router();

// GET /api/location-videos?location=Oaxaca&query=teatro
router.get('/location-videos', protect, searchVideosByLocationName);

export default router;
