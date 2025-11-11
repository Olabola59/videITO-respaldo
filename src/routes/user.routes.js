import express from "express";
import { verifyToken } from "../middleware/auth.middleware.js";
import { 
  updateProfile, 
  changePassword, 
  updateProfilePicture,
  getProfile 
} from "../controllers/user.controller.js";

const router = express.Router();

router.get("/profile", verifyToken, getProfile);
router.put("/update", verifyToken, updateProfile);
router.put("/password", verifyToken, changePassword);
router.put("/picture", verifyToken, updateProfilePicture);

export default router;