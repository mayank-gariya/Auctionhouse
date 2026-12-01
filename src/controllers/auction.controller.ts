import { Response } from "express";
import crypto from 'crypto';
import { Room, IRoom } from '../models/room.model.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { LIMITS, text, amount, isObjectId } from '../utils/validate.js';
import { withRoomLock } from '../utils/roomLock.js';
import { takeSeat } from '../utils/seats.js';

const isMember = (room: IRoom, userId: string) =>
  room.hostId === userId || room.participants.some((participant) => participant.userId === userId);

const findRoom = async (roomId: unknown) =>
  isObjectId(roomId) ? Room.findById(roomId) : null;

export const CreateRoom = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // The host is always the signed-in user, never a value sent by the browser
    const { userId, username } = req.user!;
    const name = text(req.body?.name);

    if (!name || name.length > LIMITS.roomNameMax) {
      res.status(400).json({ error: `Room name must be 1 to ${LIMITS.roomNameMax} characters.` });
      return;
    }

    const newRoom = await Room.create({
      name,
      hostId: userId,
      maxSeats: 10,
      participants: [{ userId, username }],
      itemQueue: [],
      status: 'waiting',
      createdAt: new Date(),
    });

    res.status(201).json({ message: 'Auction room created successfully', room: newRoom });
    return;
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error while creating room.' });
  }
};

export const addItemToRoom = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.user!;
    const roomId = String(req.params.roomId);
    const title = text(req.body?.title);
    const description = text(req.body?.description);
    const startingPrice = amount(req.body?.startingPrice);

    if (!title || title.length > LIMITS.titleMax) {
      res.status(400).json({ error: `Title must be 1 to ${LIMITS.titleMax} characters.` });
      return;
    }

    if (!description || description.length > LIMITS.descriptionMax) {
      res.status(400).json({ error: `Description must be 1 to ${LIMITS.descriptionMax} characters.` });
      return;
    }

    if (startingPrice === null) {
      res.status(400).json({ error: 'Starting price must be a number from 0 to 1,000,000,000.' });
      return;
    }

    await withRoomLock(roomId, async () => {
      const room = await findRoom(roomId);

      if (!room) {
        res.status(404).json({ error: 'Auction room not found.' });
        return;
      }

      if (room.hostId !== userId) {
        res.status(403).json({ error: 'Only the host can add items.' });
        return;
      }

      if (room.status !== 'waiting') {
        res.status(400).json({ error: 'Cannot add items once the auction has started.' });
        return;
      }

      if (room.itemQueue.length >= LIMITS.queueMax) {
        res.status(400).json({ error: `The queue can hold ${LIMITS.queueMax} items.` });
        return;
      }

      const newItem = {
        id: crypto.randomUUID(),
        title,
        description,
        startingPrice,
        sellerId: userId,
        status: 'pending' as const,
      };

      room.itemQueue.push(newItem);
      await room.save();

      // Tells everyone in the room to refresh the queue
      req.app.get('io')?.to(roomId).emit('queue_updated', {
        status: 'added',
        message: `New item "${title}" added to the auction queue.`
      });

      res.status(200).json({ message: 'Item added to auction queue', item: newItem, room });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to add item to queue.' });
  }
};

export const joinRoom = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { userId, username } = req.user!;
    const roomId = String(req.params.roomId);

    await withRoomLock(roomId, async () => {
      const room = await findRoom(roomId);

      if (!room) {
        res.status(404).json({ error: "Auction room not found." });
        return;
      }

      const problem = await takeSeat(room, userId, username, req.body?.character);

      if (problem) {
        res.status(403).json({ error: problem });
        return;
      }

      res.status(200).json({ message: "Joined room successfully", room });
    });
  } catch (error) {
    console.error("Join room error:", error);
    res.status(500).json({ error: "Internal server error. Try again later!" });
  }
};

export const getRoomDetails = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const room = await findRoom(req.params.roomId);

    if (!room) {
      res.status(404).json({ error: 'Auction room not found.' });
      return;
    }

    if (!isMember(room, req.user!.userId)) {
      res.status(403).json({ error: 'Join this auction room first.' });
      return;
    }

    res.status(200).json({ room });
    return;
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch room details.' });
    return;
  }
};

export const getItemsAdded = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const room = await findRoom(req.params.roomId);

    if (!room) {
      res.status(404).json({ error: 'Auction room not found.' });
      return;
    }

    if (!isMember(room, req.user!.userId)) {
      res.status(403).json({ error: 'Join this auction room first.' });
      return;
    }

    res.status(200).json({ success: true, itemQueue: room.itemQueue || [] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch room items.' });
    return;
  }
};
