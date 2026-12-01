import { request } from "./client.js";

const id = (value) => encodeURIComponent(value);

// The server identifies the user from the access token
export const createRoom = (name) => request("/rooms", { method: "POST", body: { name } });

export const joinRoom = (roomId, character) =>  request(`/rooms/join/${id(roomId)}`, { method: "POST", body: { character } });

export const getRoom = (roomId) => request(`/rooms/${id(roomId)}`);

export const addItem = (roomId, item) =>
  request(`/rooms/${id(roomId)}/items`, { method: "POST", body: item });
