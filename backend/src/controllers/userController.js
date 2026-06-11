import bcrypt from "bcrypt";
import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import {
  hasCloudinaryConfig,
  uploadImageFromBuffer,
} from "../middlewares/uploadMiddleware.js";
import User from "../models/User.js";

export const authMe = async (req, res) => {
  try {
    return res.status(200).json({ user: req.user });
  } catch (error) {
    console.error("Error in authMe:", error);
    return res.status(500).json({ message: "Loi may chu" });
  }
};

export const searchUserByUsername = async (req, res) => {
  try {
    const normalizedUsername = String(req.query?.username ?? "").trim();

    if (!normalizedUsername) {
      return res.status(400).json({ message: "Vui long nhap ten nguoi dung" });
    }

    const user = await User.findOne({
      username: { $regex: `^${normalizedUsername}$`, $options: "i" },
    }).select("_id displayName username avatarUrl");

    return res.status(200).json({ user });
  } catch (error) {
    console.error("Error in searchUserByUsername:", error);
    return res.status(500).json({ message: "Loi may chu" });
  }
};

export const uploadAvatar = async (req, res) => {
  try {
    const file = req.file;
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({ message: "Ban chua dang nhap" });
    }

    if (!file) {
      return res.status(400).json({ message: "Chua tai len tep nao" });
    }

    let avatarUrl = "";
    let avatarId = "";

    if (hasCloudinaryConfig()) {
      const result = await uploadImageFromBuffer(file.buffer);
      avatarUrl = result.secure_url;
      avatarId = result.public_id;
    } else {
      const ext =
        file.mimetype?.split("/")[1]?.toLowerCase().replace("jpeg", "jpg") || "jpg";
      const fileName = `${Date.now()}-${randomUUID()}.${ext}`;
      const uploadDir = path.resolve("uploads", "avatars");
      const filePath = path.join(uploadDir, fileName);

      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(filePath, file.buffer);

      avatarUrl = `${req.protocol}://${req.get("host")}/uploads/avatars/${fileName}`;
      avatarId = `local:${fileName}`;
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        avatarUrl,
        avatarId,
      },
      { new: true }
    ).select("avatarUrl");

    if (!updatedUser?.avatarUrl) {
      return res.status(400).json({ message: "Cap nhat anh dai dien that bai" });
    }

    return res.status(200).json({ avatarUrl: updatedUser.avatarUrl });
  } catch (error) {
    console.error("Error in uploadAvatar:", error);
    return res.status(500).json({
      message: error?.message || "Tai anh len that bai",
    });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({ message: "Ban chua dang nhap" });
    }

    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "Vui long nhap mat khau hien tai va mat khau moi" });
    }

    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "Mat khau moi phai co it nhat 6 ky tu" });
    }

    const existingUser = await User.findById(userId).select("hashedPassword");

    if (!existingUser) {
      return res.status(404).json({ message: "Khong tim thay nguoi dung" });
    }

    const passwordCorrect = await bcrypt.compare(
      currentPassword,
      existingUser.hashedPassword
    );

    if (!passwordCorrect) {
      return res.status(400).json({ message: "Mat khau hien tai khong dung" });
    }

    const sameAsOld = await bcrypt.compare(newPassword, existingUser.hashedPassword);

    if (sameAsOld) {
      return res.status(400).json({
        message: "Mat khau moi phai khac mat khau hien tai",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await User.findByIdAndUpdate(userId, { hashedPassword });

    return res.status(200).json({ message: "Doi mat khau thanh cong" });
  } catch (error) {
    console.error("Error in changePassword:", error);
    return res.status(500).json({ message: "Loi may chu" });
  }
};
