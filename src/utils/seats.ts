import type { IRoom } from '../models/room.model.js';
import { characterId } from './validate.js';

// Adds the user to the room if there is a seat. The host always keeps one seat.
export const takeSeat = async (room: IRoom, userId: string, username: string, character?: unknown): Promise<string | null> => {
  if (room.status === 'ended') return 'This auction has ended.';

  const chosen = characterId(character);
  const seated = room.participants.find((participant) => participant.userId === userId);

  if (seated) {
    if (chosen && seated.character !== chosen) {
      seated.character = chosen;
      await room.save();
    }
    return null;
  }

  const bidders = room.participants.filter((participant) => participant.userId !== room.hostId);

  if (userId !== room.hostId && bidders.length >= room.maxSeats - 1) {
    return `Auction room is full! Maximum ${room.maxSeats} seats allowed.`;
  }

  room.participants.push({ userId, username, character: chosen });
  await room.save();
  return null;
};