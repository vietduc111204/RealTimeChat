import { useAuthStore } from "@/stores/useAuthStore";
import type { Conversation } from "@/types/chat";
import { type KeyboardEvent, useState } from "react";
import { Button } from "../ui/button";
import { ImagePlus, Send } from "lucide-react";
import { Input } from "../ui/input";
import EmojiPicker from "./EmojiPicker";
import { useChatStore } from "@/stores/useChatStore";
import { toast } from "sonner";

const MessageInput = ({ selectedConvo }: { selectedConvo: Conversation }) => {
  const { user } = useAuthStore();
  const { sendDirectMessage, sendGroupMessage, loading } = useChatStore();
  const [value, setValue] = useState("");

  if (!user) return null;

  const sendMessage = async () => {
    if (!value.trim() || loading) return;
    const currValue = value;
    setValue("");

    try {
      if (selectedConvo.type === "direct") {
        const participants = selectedConvo.participants;
        const otherUser = participants.filter((p) => p._id !== user._id)[0];
        if (!otherUser?._id) return;
        await sendDirectMessage(otherUser._id, currValue);
      } else {
        await sendGroupMessage(selectedConvo._id, currValue);
      }
    } catch (error) {
      console.error(error);
      toast.error("Loi xay ra khi gui tin nhan. Ban hay thu lai!");
      setValue(currValue);
    }
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void sendMessage();
    }
  };

  return (
    <div className="flex min-h-[56px] items-center gap-2 bg-background p-3">
      <Button
        variant="ghost"
        size="icon"
        className="transition-smooth hover:bg-primary/10"
        type="button"
      >
        <ImagePlus className="size-4" />
      </Button>

      <div className="relative flex-1">
        <Input
          onKeyDown={handleKeyPress}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Soạn tin nhắn..."
          className="h-9 resize-none border-border/50 bg-white pr-20 transition-smooth focus:border-primary/50"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          <EmojiPicker onChange={(emoji: string) => setValue((prev) => `${prev}${emoji}`)} />
        </div>
      </div>

      <Button
        onClick={() => void sendMessage()}
        className="bg-gradient-chat transition-smooth hover:scale-105 hover:shadow-glow"
        disabled={!value.trim() || loading}
        type="button"
      >
        <Send className="size-4 text-white" />
      </Button>
    </div>
  );
};

export default MessageInput;
