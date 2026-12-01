const queues = new Map<string, Promise<unknown>>();

// Runs changes to one room one after another, so two saves never overwrite each other
export const withRoomLock = <T>(roomId: string, task: () => Promise<T>): Promise<T> => {
  const run = (queues.get(roomId) ?? Promise.resolve()).then(task);
  const settled = run.catch(() => undefined);

  queues.set(roomId, settled);
  settled.then(() => {
    if (queues.get(roomId) === settled) queues.delete(roomId);
  });
  return run;
};
