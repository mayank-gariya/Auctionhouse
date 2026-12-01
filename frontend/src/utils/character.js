// The backend has no character field, so the choice lives in this browser only
const key = (roomId, userId) => `character:${roomId}:${userId}`;

export const saveCharacter = (roomId, userId, id) => sessionStorage.setItem(key(roomId, userId), id);
export const loadCharacter = (roomId, userId) => sessionStorage.getItem(key(roomId, userId));
