
import { Server, Socket } from "socket.io";
import { Room, IRoom, IAuctionItem } from "../models/room.model.js";
import { userFromToken } from "../middleware/auth.middleware.js";
import { amount, isObjectId } from "../utils/validate.js";
import { withRoomLock } from "../utils/roomLock.js";
import { takeSeat } from "../utils/seats.js";

// Store active auction timers and their remaining time.
const auctionTimers = new Map<string, NodeJS.Timeout>();
const auctionEndsAt = new Map<string, number>();
const auctionRemaining = new Map<string, number>();
const auctionDurations = new Map<string, number>();

// Timer length in seconds, chosen by the host for each room
const DEFAULT_DURATION = 30;
const MIN_DURATION = 10;
const MAX_DURATION = 300;

const getDuration = (roomId: string) =>
    auctionDurations.get(roomId) ?? DEFAULT_DURATION;

// Each socket may send this many events in one window
const EVENT_LIMIT = 30;
const EVENT_WINDOW = 5000;

const clearAuctionState = (roomId: string) => {
    clearTimeout(auctionTimers.get(roomId));
    auctionTimers.delete(roomId);
    auctionEndsAt.delete(roomId);
    auctionRemaining.delete(roomId);
};

const isFinished = (item: IAuctionItem) =>
    item.status === "sold" || item.status === "unsold";

export const configureSockets = (io: Server) => {
    // Saves the result of an item and tells everyone in the room
    const finishItem = async (room: IRoom, item: IAuctionItem) => {
        const roomId = String(room._id);
        const itemId = item.id;

        // Determine auction result
        const hasWinner =
            Boolean(item.highestBidderId) &&
            Boolean(item.highestBidderName) &&
            Number(item.currentBid) > 0;

        if (hasWinner) {
            item.status = "sold";
        } else {
            item.status = "unsold";
        }

        await room.save();

        // Notify everyone that the timer ended
        io.to(roomId).emit("auction_timer_end", {
            itemId,
            message: "Bidding time has ended."
        });

        // Broadcast winner or unsold result
        if (hasWinner) {
            console.log(
                `🏆 Item "${item.title}" sold to ${item.highestBidderName} for $${item.currentBid}`
            );

            io.to(roomId).emit("auction_winner", {
                itemId,
                itemTitle: item.title,
                winnerId: item.highestBidderId,
                winnerName: item.highestBidderName,
                winningBid: item.currentBid
            });

            io.to(roomId).emit("queue_updated", {
                itemId,
                status: "sold",
                message: `${item.title} was sold to ${item.highestBidderName} for $${item.currentBid}.`
            });

        } else {
            console.log(
                `⚠️ Item "${item.title}" ended without any bids.`
            );

            io.to(roomId).emit("auction_winner", {
                itemId,
                itemTitle: item.title,
                winnerId: null,
                winnerName: null,
                winningBid: null
            });

            io.to(roomId).emit("queue_updated", {
                itemId,
                status: "unsold",
                message: `${item.title} received no bids and is unsold.`
            });
        }
    };

    // Runs when the countdown of an item reaches zero
    const expireItem = (roomId: string, itemId: string, endsAt: number) =>
        withRoomLock(roomId, async () => {
            // A pause or restart in the meantime makes this timer stale
            if (auctionEndsAt.get(roomId) !== endsAt) return;

            const room = await Room.findById(roomId);
            const item = room?.itemQueue.find(
                auctionItem => String(auctionItem.id) === itemId
            );

            if (!room || !item || item.status !== "active") return;

            console.log(`⏰ Timer ended for item ${itemId}`);

            clearAuctionState(roomId);
            await finishItem(room, item);
        }).catch(error => {
            console.error("❌ Error ending auction timer:", error);
        });

    // Only signed-in users can open a socket
    io.use(async (socket, next) => {
        try {
            const user = await userFromToken(socket.handshake.auth?.token);

            if (!user) return next(new Error("unauthorized"));

            socket.data.userId = user.userId;
            socket.data.username = user.username;
            next();
        } catch (error) {
            console.error("❌ Socket authentication error:", error);
            next(new Error("server_error"));
        }
    });

    io.on("connection", (socket: Socket) => {
        console.log(`🔌 User connected: ${socket.id}`);

        let windowStart = Date.now();
        let eventCount = 0;

        socket.use((_event, next) => {
            const now = Date.now();

            if (now - windowStart > EVENT_WINDOW) {
                windowStart = now;
                eventCount = 0;
            }

            if (++eventCount <= EVENT_LIMIT) next();
        });

        // Registers a room event: checks the room, locks it and handles errors
        const onRoom = (
            event: string,
            rejectEvent: string,
            failure: string,
            handler: (
                room: IRoom,
                data: Record<string, unknown>,
                reject: (message: string) => void
            ) => Promise<unknown>
        ) => {
            socket.on(event, async (payload: unknown) => {
                const reject = (message: string) => {
                    socket.emit(rejectEvent, { message });
                };

                try {
                    const data = (payload ?? {}) as Record<string, unknown>;
                    const { roomId } = data;

                    if (!isObjectId(roomId)) {
                        return reject("Auction room not found.");
                    }

                    // Every event except joining must be for the joined room
                    if (event !== "join-auction" && socket.data.roomId !== roomId) {
                        return reject("You are not a participant in this auction.");
                    }

                    await withRoomLock(roomId, async () => {
                        const room = await Room.findById(roomId);

                        if (!room) return reject("Auction room not found.");

                        if (room.status === "ended") {
                            return reject("This auction has ended.");
                        }

                        await handler(room, data, reject);
                    });
                } catch (error) {
                    console.error(`❌ Error in ${event}:`, error);
                    reject(failure);
                }
            });
        };

        const isHost = (room: IRoom) =>
            String(room.hostId) === String(socket.data.userId);

        const findItem = (room: IRoom, itemId: unknown) =>
            room.itemQueue.find(
                auctionItem => String(auctionItem.id) === String(itemId)
            );

        // JOIN AUCTION
        onRoom("join-auction", "join_rejected", "Failed to join the auction.", async (room, data, reject) => {
            const roomId = String(room._id);
            const { userId, username } = socket.data;

            if (socket.data.roomId && socket.data.roomId !== roomId) {
                return reject("Leave the current auction first.");
            }

            const problem = await takeSeat(room, userId, username, data.character);

            if (problem) return reject(problem);

            socket.data.roomId = roomId;
            socket.join(roomId);

            console.log(`👤 User ${username} joined socket room: ${roomId}`);

            socket.emit("timer_duration_updated", {
                seconds: getDuration(roomId)
            });

            // Synchronize timer for users joining an active auction
            const currentItem = findItem(room, room.currentItemId);
            const endsAt = auctionEndsAt.get(roomId);

            if (currentItem?.status === "active" && endsAt) {
                socket.emit("auction_timer_start", {
                    itemId: currentItem.id,
                    endsAt,
                    serverNow: Date.now()
                });
            }

            socket.to(roomId).emit("user_joined_broadcast", {
                userId,
                username,
                participants: room.participants,
                message: `${username} has taken a seat in auction`
            });
        });

        // PLACE BID
        onRoom("place-bid", "bid_rejected", "Failed to place bid.", async (room, data, reject) => {
            const roomId = String(room._id);
            // The bidder comes from the access token, not from the browser
            const { userId, username } = socket.data;

            const participant = room.participants.find(
                participant => String(participant.userId) === String(userId)
            );

            if (!participant) {
                return reject("You are not a participant in this auction.");
            }

            if (isHost(room)) return reject("Host cannot place bids.");

            const item = findItem(room, data.itemId);

            if (!item) return reject("Auction item not found.");

            // Ensure this is the currently selected item
            if (String(room.currentItemId) !== String(item.id)) {
                return reject("This item is not currently selected.");
            }

            // Bidding only allowed for active items
            const endsAt = auctionEndsAt.get(roomId);

            if (item.status !== "active" || !endsAt || Date.now() >= endsAt) {
                return reject("Bidding is not open for this item.");
            }

            // Validate bid amount
            const currentBid =
                Number(item.currentBid) ||
                Number(item.startingPrice) ||
                0;

            const newBid = typeof data.bidAmount === "number" ? amount(data.bidAmount) : null;

            if (newBid === null) return reject("Enter a valid bid amount.");

            if (newBid <= currentBid) {
                return reject(`Bid must be higher than the current bid of $${currentBid}.`);
            }

            // Save highest bid
            item.currentBid = newBid;
            item.highestBidderId = userId;
            item.highestBidderName = username;

            await room.save();

            console.log(`💰 New highest bid in room ${roomId}: $${newBid} by ${username}`);

            // Broadcast bid to everyone
            io.to(roomId).emit("bid_update", {
                userId,
                username,
                bidAmount: newBid,
                itemId: item.id,
                timestamp: new Date()
            });
        });

        // START / PAUSE / RESUME / CLOSE ITEM
        onRoom("item_status_update", "status_update_rejected", "Failed to update item status.", async (room, data, reject) => {
            const roomId = String(room._id);
            const { status } = data;

            // Only host can control auction
            if (!isHost(room)) {
                return reject("Only the host can control the auction.");
            }

            if (status !== "active" && status !== "pending" && status !== "unsold") {
                return reject("Unknown item status.");
            }

            const item = findItem(room, data.itemId);

            if (!item) return reject("Auction item not found.");

            if (isFinished(item)) return reject("This item is already finished.");

            const current = findItem(room, room.currentItemId);
            const isCurrent = String(room.currentItemId) === String(item.id);

            if (status === "active") {
                if (item.status === "active" && auctionTimers.has(roomId)) {
                    return reject("This item is already running.");
                }

                if (!isCurrent && current && !isFinished(current)) {
                    return reject("Finish the current item before starting another one.");
                }
            } else if (!isCurrent) {
                return reject("This item is not currently selected.");
            } else if (status === "pending" && item.status !== "active") {
                return reject("This item is not running.");
            }

            let startedEndsAt: number | null = null;
            let remainingTime = 0;

            // Update item status
            item.status = status;

            if (status === "active") {
                room.status = "live";
                room.currentItemId = item.id;

                // Use saved remaining time or the host's timer length
                remainingTime = isCurrent
                    ? auctionRemaining.get(roomId) ?? getDuration(roomId) * 1000
                    : getDuration(roomId) * 1000;
                startedEndsAt = Date.now() + remainingTime;
            }

            // Save updated item status
            await room.save();

            if (status === "active" && startedEndsAt) {
                clearAuctionState(roomId);
                auctionEndsAt.set(roomId, startedEndsAt);

                const endsAt = startedEndsAt;
                auctionTimers.set(
                    roomId,
                    setTimeout(() => expireItem(roomId, item.id, endsAt), remainingTime)
                );

                console.log(`⏱️ Auction timer started for ${item.title}: ${Math.ceil(remainingTime / 1000)} seconds`);

                // Broadcast synchronized timer to everyone
                io.to(roomId).emit("auction_timer_start", {
                    itemId: item.id,
                    endsAt,
                    serverNow: Date.now()
                });
            } else {
                const endsAt = auctionEndsAt.get(roomId);

                clearTimeout(auctionTimers.get(roomId));
                auctionTimers.delete(roomId);
                auctionEndsAt.delete(roomId);

                // Preserve remaining time when paused
                if (status === "pending" && endsAt) {
                    auctionRemaining.set(roomId, Math.max(0, endsAt - Date.now()));
                }

                // Closing the item permanently ends its timer
                if (status === "unsold") auctionRemaining.delete(roomId);
            }

            console.log(`🎛️ Host changed item "${item.title}" status to ${status}`);

            // Notify everyone about the status change
            io.to(roomId).emit("queue_updated", {
                itemId: item.id,
                status,
                message: `Item ${item.title} is now ${status}.`
            });
        });

        // SELL THE CURRENT ITEM TO THE HIGHEST BIDDER
        onRoom("sell_item", "status_update_rejected", "Failed to sell the item.", async (room, data, reject) => {
            if (!isHost(room)) {
                return reject("Only the host can control the auction.");
            }

            const item = findItem(room, data.itemId);

            if (!item) return reject("Auction item not found.");

            // A paused item is "pending" but can still be sold
            if (String(room.currentItemId) !== String(item.id) || isFinished(item)) {
                return reject("This item is not open for sale.");
            }

            if (!item.highestBidderId) {
                return reject("There are no bids on this item yet.");
            }

            clearAuctionState(String(room._id));
            await finishItem(room, item);
        });

        // CHANGE THE TIMER LENGTH
        onRoom("set_timer_duration", "timer_duration_rejected", "Failed to change the timer.", async (room, data, reject) => {
            const roomId = String(room._id);
            const { seconds } = data;

            if (!isHost(room)) {
                return reject("Only the host can change the timer.");
            }

            if (
                typeof seconds !== "number" ||
                !Number.isInteger(seconds) ||
                seconds < MIN_DURATION ||
                seconds > MAX_DURATION
            ) {
                return reject(`Timer must be between ${MIN_DURATION} and ${MAX_DURATION} seconds.`);
            }

            if (auctionTimers.has(roomId)) {
                return reject("Pause or finish the current item before changing the timer.");
            }

            // A paused item keeps its remaining time; this applies to the next fresh start
            auctionDurations.set(roomId, seconds);

            io.to(roomId).emit("timer_duration_updated", { seconds });
        });

        // SELECT NEXT AUCTION ITEM
        onRoom("next-auction-item", "next_item_rejected", "Failed to select the next item.", async (room, _data, reject) => {
            const roomId = String(room._id);

            // Only host can select next item
            if (!isHost(room)) {
                return reject("Only the host can select the next item.");
            }

            const currentItem = findItem(room, room.currentItemId);

            // Current item must be finished
            if (currentItem && !isFinished(currentItem)) {
                return reject("Finish the current item before selecting the next one.");
            }

            // Find next pending item
            const nextItem = room.itemQueue.find(
                item =>
                    item.status === "pending" &&
                    String(item.id) !== String(room.currentItemId)
            );

            if (!nextItem) {
                return reject("There are no more items in the auction queue.");
            }

            // Select next item
            room.currentItemId = nextItem.id;
            auctionRemaining.delete(roomId);

            await room.save();

            console.log(`➡️ Host selected next item: ${nextItem.title}`);

            io.to(roomId).emit("next_item_selected", {
                itemId: nextItem.id,
                item: nextItem
            });
        });

        // END THE WHOLE AUCTION
        onRoom("end_auction", "status_update_rejected", "Failed to end the auction.", async (room, _data, reject) => {
            const roomId = String(room._id);

            if (!isHost(room)) {
                return reject("Only the host can end the auction.");
            }

            const current = findItem(room, room.currentItemId);

            // An item that was running or paused closes without a sale
            if (current && !isFinished(current) && (current.status === "active" || auctionRemaining.has(roomId))) {
                current.status = "unsold";
            }

            room.status = "ended";
            await room.save();

            clearAuctionState(roomId);
            auctionDurations.delete(roomId);

            console.log(`🏁 Host ended auction ${roomId}`);

            io.to(roomId).emit("auction_ended", {
                message: "The host has ended the auction."
            });
        });

        // DISCONNECT
        socket.on("disconnect", async () => {
            console.log(`❌ User disconnected: ${socket.id}`);

            const { roomId, userId, username } = socket.data;

            if (!roomId) return;

            try {
                await withRoomLock(roomId, async () => {
                    // The same user may still be connected from another tab
                    const sockets = await io.in(roomId).fetchSockets();

                    if (sockets.some(other => other.data.userId === userId)) return;

                    const updatedRoom = await Room.findByIdAndUpdate(
                        roomId,
                        { $pull: { participants: { userId } } },
                        { returnDocument: "after" }
                    );

                    io.to(roomId).emit("user_left_broadcast", {
                        userId,
                        participants: updatedRoom?.participants,
                        message: `${username} has left the auction`
                    });

                    console.log(`🧹 Cleaned up user ${userId} from room ${roomId}`);
                });
            } catch (error) {
                console.error("❌ Error cleaning up disconnected user:", error);
            }
        });
    });
};
