import api from "@/lib/axios";

export const userService = {
  uploadAvatar: async (formData: FormData) => {
    const res = await api.post("/users/uploadAvatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await api.patch("/users/password", {
      currentPassword,
      newPassword,
    });

    return res.data;
  },
};
