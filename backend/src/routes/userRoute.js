import express from "express";
import {
  authMe,
  changePassword,
  uploadAvatar,
  searchUserByUsername,
} from "../controllers/userController.js";
import { upload } from "../middlewares/uploadMiddleware.js";

const router = express.Router();

router.get("/me", authMe);
router.get("/search", searchUserByUsername);
router.post("/uploadAvatar", (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (error) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "Kích thước ảnh tối đa là 5MB" });
      }

      return res.status(400).json({ message: error.message || "Upload ảnh thất bại" });
    }

    next();
  });
}, uploadAvatar);
router.patch("/password", changePassword);

export default router;
