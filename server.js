import express from "express";
import dotenv from "dotenv";
import cors from "cors";

import authRoutes from "./src/routes/auth.routes.js";
import videoRoutes from "./src/routes/video.routes.js";
import userRoutes from "./src/routes/user.routes.js";
//import youtubeLocationRoutes from './src/routes/youtubeLocation.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());


// Rutas principales
app.use("/api/auth", authRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/usuario", userRoutes);

//app.use('/api', youtubeLocationRoutes);

// Servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});
