import { useCallback, useEffect, useRef, useState } from "react";
import { getRoom, joinRoom } from "../api/rooms.js";
import { ApiError, refreshSession } from "../api/client.js";
import { createSocket } from "../socket/createSocket.js";
import { EMIT, ON } from "../socket/events.js";

export function useAuctionRoom(roomId,character) {
  const [room, setRoom] = useState(null);
  const [error, setError] = useState(null);
  const [feed, setFeed] = useState([]);
  const [seconds, setSeconds] = useState(30);
  const [winner, setWinner] = useState(null);
  const [notice, setNotice] = useState("");
  const [connected, setConnected] = useState(false);
  const [duration, setDuration] = useState(30);
  const [pausedId, setPausedId] = useState(null);
  const [ended, setEnded] = useState(false);
  const socketRef = useRef(null);
  const durationRef = useRef(30);
  const clockInUse = useRef(false);

  // "details" carries the author and amount used by the chat styling
  const log = useCallback((text, details = {}) => {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setFeed((list) => [...list, { id: crypto.randomUUID(), text, time, ...details }]);
  }, []);

  useEffect(() => {
    let active = true;
    let timer;
    let reveal;
    let retried = false;
    const socket = createSocket();
    socketRef.current = socket;

    const refresh = () =>
      getRoom(roomId)
        .then((data) => active && setRoom(data.room))
        .catch((err) => console.error("Room refresh error:", err));

    const reject = (data) => {
      log(data.message);
      setNotice(data.message);
    };

    socket.on("connect", () => {
      retried = false;
      setConnected(true);
      socket.emit(EMIT.JOIN, { roomId, character });
      log("Connected to live auction stream.");
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("connect_error", async (err) => {
      // An expired token is renewed once before reconnecting
      if (err.message === "unauthorized" && !retried) {
        retried = true;
        if ((await refreshSession()) && active) socket.connect();
        return;
      }
      log("Unable to connect to live auction stream.");
    });
    socket.on(ON.JOIN_REJECTED, (data) => setError(new ApiError(data.message, 403)));
    socket.on(ON.ENDED, (data) => { log(data.message); setEnded(true); });

    socket.on(ON.USER_JOINED, (data) => { log(data.message, { author: data.username }); refresh(); });
    socket.on(ON.USER_LEFT, (data) => { log(data.message); refresh(); });
    socket.on(ON.QUEUE_UPDATED, (data) => { log(data.message); refresh(); });
    socket.on(ON.NEXT_SELECTED, (data) => {
      log(`Next item selected: ${data.item.title}`);
      clockInUse.current = false;
      setPausedId(null);
      setSeconds(durationRef.current);
      refresh();
    });
    socket.on(ON.BID_UPDATE, (data) => {
      log(`${data.username} has placed a bid on item: $${data.bidAmount}`, {
        author: data.username, amount: data.bidAmount,
      });
      setRoom((current) => current && {
        ...current,
        itemQueue: current.itemQueue.map((item) =>
          item.id === data.itemId
            ? { ...item, currentBid: data.bidAmount, highestBidderId: data.userId, highestBidderName: data.username }
            : item),
      });
    });

    socket.on(ON.DURATION, ({ seconds: length }) => {
      refresh();
      if (length !== durationRef.current) log(`Timer set to ${length} seconds.`);
      durationRef.current = length;
      setDuration(length);
      // A running or paused clock keeps its own time
      if (!clockInUse.current) setSeconds(length);
      setNotice("");
    });

    socket.on(ON.TIMER_START, ({ endsAt, serverNow }) => {
      clearInterval(timer);
      clockInUse.current = true;
      setPausedId(null);
      // Corrects for the difference between server and client clocks
      const offset = serverNow - Date.now();
      const tick = () => setSeconds(Math.max(0, Math.ceil((endsAt - Date.now() - offset) / 1000)));
      tick();
      timer = setInterval(tick, 250);
    });
    socket.on(ON.TIMER_END, () => { clearInterval(timer); setPausedId(null); setSeconds(0); });
    socket.on(ON.QUEUE_UPDATED, (data) => {
      if (data.status === "active" || data.status === "added") return;
      clearInterval(timer);
      setPausedId(data.status === "pending" ? data.itemId : null);
    });
    socket.on(ON.WINNER, (data) => {
      log(data.winnerName
        ? `Auction ended. ${data.winnerName} won ${data.itemTitle}.`
        : `${data.itemTitle} ended without bids.`);
      // Gives the item time to fly off the table first
      reveal = setTimeout(() => setWinner(data), 2600);
    });

    socket.on(ON.BID_REJECTED, reject);
    socket.on(ON.STATUS_REJECTED, reject);
    socket.on(ON.NEXT_REJECTED, reject);
    socket.on(ON.DURATION_REJECTED, reject);

    // Joining first makes sure this user holds a seat before reading the room
    joinRoom(roomId,character)
      .then((data) => {
        if (!active) return;
        setRoom(data.room);
        socket.connect();
      })
      .catch((err) => active && setError(err));

    return () => {
      active = false;
      clearInterval(timer);
      clearTimeout(reveal);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [roomId, log]);

  const emit = useCallback((event, payload) => {
    if (!socketRef.current?.connected) return setNotice("You are not connected to the auction.");
    setNotice("");
    socketRef.current.emit(event, { roomId, ...payload });
  }, [roomId]);

  return { room, error, feed, seconds, duration, pausedId, ended, winner, setWinner, notice, setNotice, connected, emit, log, setRoom };
}
