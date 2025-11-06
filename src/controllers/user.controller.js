import bcrypt from "bcryptjs";
import db from "../config/db.js";

export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { profile_picture, nationality, safe_mode, language } = req.body;

    await db.query(
      "UPDATE users SET profile_picture=?, nationality=?, safe_mode=?, language=? WHERE id=?",
      [profile_picture, nationality, safe_mode, language, userId]
    );

    res.json({ message: "Perfil actualizado correctamente" });
  } catch (error) {
    res.status(500).json({ message: "Error al actualizar perfil", error });
  }
};

export const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    const [rows] = await db.query("SELECT password FROM users WHERE id=?", [userId]);
    if (!rows.length) return res.status(404).json({ message: "Usuario no encontrado" });

    const valid = await bcrypt.compare(currentPassword, rows[0].password);
    if (!valid) return res.status(401).json({ message: "Contraseña actual incorrecta" });

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.query("UPDATE users SET password=? WHERE id=?", [hashed, userId]);

    res.json({ message: "Contraseña actualizada correctamente" });
  } catch (error) {
    res.status(500).json({ message: "Error al cambiar contraseña", error });
  }
};
