import { userService } from "@/services/userService";
import type { UserState } from "@/types/store";
import { create } from "zustand";
import { useAuthStore } from "./useAuthStore";
import { toast } from "sonner";
import { useChatStore } from "./useChatStore";

export const useUserStore = create<UserState>(() => ({
  updateAvatarUrl: async (formData) => {
    try {
      const { user, setUser } = useAuthStore.getState();
      const data = await userService.uploadAvatar(formData);

      if (user) {
        setUser({
          ...user,
          avatarUrl: data.avatarUrl,
        });

        useChatStore.getState().fetchConversations();
      }

      toast.success("Cập nhật ảnh đại diện thành công");
    } catch (error) {
      console.error("Lỗi khi updateAvatarUrl", error);

      const errorMessage =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Tải ảnh đại diện không thành công";

      toast.error(errorMessage);
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    try {
      const data = await userService.changePassword(
        currentPassword,
        newPassword
      );

      const message = data?.message ?? "Đổi mật khẩu thành công";
      toast.success(message);

      return message;
    } catch (error) {
      console.error("Lỗi khi changePassword", error);

      const errorMessage =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Đổi mật khẩu không thành công";

      toast.error(errorMessage);
      throw error;
    }
  },
}));
