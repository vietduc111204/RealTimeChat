import Conversation from "../models/Conversation.js";
import Friend from "../models/Friend.js";

const pair = (a, b) => (a<b ? [a, b] : [b, a]);
export const checkFriendship = async (req, res, next) => {
    try {
        const me = req.user._id;
        const recipientId = req.body?.recipientId ?? null;
        const memberIds = req.body?.memberIds ?? [];

        if (!recipientId && memberIds.length === 0) {
            return res.status(400).json({
                message: "Cần cung cấp recipientId hoặc memberIds"
            });
        }

        const check = async (otherId) => {
            return await Friend.findOne({
                $or: [
                    { userA: me, userB: otherId },
                    { userA: otherId, userB: me }
                ]
            });
        };

        if (recipientId) {
            const isFriend = await check(recipientId);
            if (!isFriend) {
                return res.status(403).json({
                    message: "Bạn chưa kết bạn với người này"
                });
            }
            return next();
        }

        const results = await Promise.all(
            memberIds.map(async (id) => {
                const isFriend = await check(id);
                return isFriend ? null : id;
            })
        );

        const notFriends = results.filter(Boolean);

        if (notFriends.length > 0) {
            return res.status(403).json({
                message: "Bạn chưa kết bạn với người dùng này",
                notFriends
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({
            message: "Đã xảy ra lỗi khi kiểm tra mối quan hệ bạn bè",
            error: error.message
        });
    }
};

export const checkGroupMembership = async (req, res, next) => {
    try {
        const {conversationId} = req.body;
        const userId = req.user._id;
        
        const conversation = await Conversation.findById(conversationId);

        if(!conversation){
            return res.status(404).json({message: "Cuộc trò chuyện không tồn tại"});
        }

        const isMember = conversation.participants.some((p) => p.userId.toString() === userId.toString());

        if (!isMember) {
            return res.status(403).json({message: "Bạn không phải là thành viên của cuộc trò chuyện này"});
        }

        req.conversation = conversation;
        next();
    } catch (error) {
        return res.status(500).json({message: "Đã xảy ra lỗi khi kiểm tra thành viên nhóm", error: error.message});
    }
}