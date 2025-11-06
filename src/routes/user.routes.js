import express from "express";
import { verifyToken } from "../middleware/auth.middleware.js";
import { updateProfile, changePassword } from "../controllers/user.controller.js";

const router = express.Router();

router.put("/update", verifyToken, updateProfile);
router.put("/password", verifyToken, changePassword);

export default router;
