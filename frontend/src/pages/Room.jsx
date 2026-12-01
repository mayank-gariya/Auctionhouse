import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Avatar from "../components/Avatar.jsx";
import AuctionTable from "../components/AuctionTable.jsx";
import ItemPile from "../components/ItemPile.jsx";
import LiveChat from "../components/LiveChat.jsx";
import HostPanel from "../components/HostPanel.jsx";
import CurrentBid from "../components/CurrentBid.jsx";
import CopyId from "../components/CopyId.jsx";
import TimerControls from "../components/TimerControls.jsx";
import Opening from "../components/Opening.jsx";
import ErrorPage from "./ErrorPage.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useAuctionRoom } from "../hooks/useAuctionRoom.js";
import { loadCharacter } from "../utils/character.js";
import { EMIT } from "../socket/events.js";
import { getRoom } from "../api/rooms.js";
import { isAmount } from "../utils/validation.js";
function currentItem(room) {
  if (room.currentItemId) return room.itemQueue.find((i) => i.id === room.currentItemId);
  return room.itemQueue.find((i) => i.status === "pending" || i.status === "active");
}

function Seat({ person, className, isHost }) {
  return (
    <div className={`seat ${className}`}>
      <span>{person ? `${person.username}${isHost ? " (Host)" : ""}` : " "}</span>
      <div className={person ? "box" : "box empty"}>
        {person ? <Avatar id={person.character} size="90%" /> : "?"}
      </div>
    </div>
  );
}

export default function Room() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { room, error, feed, seconds, duration, pausedId, ended, winner, setWinner, notice, setNotice, connected, emit, setRoom } =
    useAuctionRoom(roomId, loadCharacter(roomId, user.id));
  const [bid, setBid] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);

  // Everyone leaves when the server confirms that the auction has ended
  useEffect(() => {
    if (!ended) return;
    const timer = setTimeout(() => navigate("/"), 3000);
    return () => clearTimeout(timer);
  }, [ended]);

  if (error) return <ErrorPage status={error.status} message={error.message} />;
  if (!room) return <main className="room"><p className="loading">Loading room...</p></main>;

  const item = currentItem(room);
  const isHost = room.hostId === user.id;
  const host = room.participants.find((p) => p.userId === room.hostId);
  const bidders = room.participants.filter((p) => p.userId !== room.hostId);
  const price = item ? item.currentBid || item.startingPrice : 0;
  // Sold and unsold lots leave the table
  const onTable = item && (item.status === "pending" || item.status === "active") ? item : null;
  const waiting = room.itemQueue.filter((lot) => lot.status === "pending" && lot.id !== onTable?.id);

  function placeBid(event) {
    event.preventDefault();
    if (!item) return setNotice("There is no item currently in the auction.");
    if (item.status !== "active") return setNotice("Bidding is not open for this item.");
    if (!isAmount(bid.trim())) return setNotice("Enter a valid amount with at most two decimals.");
    if (!(Number(bid) > price)) return setNotice(`Bid must be higher than the current bid of $${price}`);
    emit(EMIT.PLACE_BID, { bidAmount: Number(bid), itemId: item.id });
    setBid("");
  }

  const paused = item?.status === "pending" && item.id === pausedId;

  function endAuction() {
    setConfirmEnd(false);
    emit(EMIT.END, {});
  }

  const exit = () => (isHost ? setConfirmEnd(true) : navigate("/"));
  const exitLabel = isHost ? "End auction" : "Leave auction";

  async function added() {
    setNotice("");
    try {
      setRoom((await getRoom(roomId)).room);
    } catch (err) {
      setNotice(err.message);
    }
  }

  const clock = [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");

  return (
    <main className="room">
      <Opening />
      <header className="room-head">
        <div className="room-title">
          <strong>{room.name}</strong>
          <CopyId id={room._id} onError={setNotice} />
        </div>
        <div className="timer">
          <time>{clock}</time>
          {isHost && <TimerControls item={item} paused={paused} emit={emit} />}
        </div>
        <button className="exit" onClick={exit}>{exitLabel}</button>
      </header>

      <LiveChat feed={feed} />

      <section className="table-area" aria-label="Auction table">
        <AuctionTable item={onTable} />
        <div className="lot" key={onTable?.id || "none"}>
          <strong>{onTable?.title || (item ? "Waiting for next item..." : "Waiting for host to queue item...")}</strong>
          {onTable && <span>${price}{onTable.highestBidderName ? ` · ${onTable.highestBidderName}` : ""}</span>}
          {onTable && <small>{onTable.description} · Starting ${onTable.startingPrice} · {onTable.status}</small>}
        </div>
        {Array.from({ length: room.maxSeats - 1 }, (_, i) => (
              <Seat key={i} className={`s${i}`} person={bidders[i]} />
        ))}
              <Seat className="host" person={host} isHost />
      </section>

      <aside className="side">
        <ItemPile items={waiting} />
        <CurrentBid item={onTable} />
      </aside>

      <div className="room-controls">
        {isHost
          ? <HostPanel room={room} duration={duration} running={item?.status === "active"} emit={emit}
              onAdded={added} onError={setNotice} />
          : <div />}
        <p className="notice" role="alert">{notice}</p>
        <form className="bid" onSubmit={placeBid} noValidate>
          <h2>{isHost ? "You are the host" : "Bid here"}</h2>
          {isHost ? <p>Bidding is disabled for the host.</p> : (
            <>
              <input type="number" value={bid} onChange={(e) => setBid(e.target.value)}
                placeholder="Enter amount" aria-label="Bid amount" />
              <button disabled={!connected}>Bid</button>
            </>
          )}
        </form>
      </div>

      {winner && (
        <div className="modal">
          <div className="winner">
            <h2>{winner.winnerName ? "Sold!" : "Unsold"}</h2>
            <p>{winner.winnerName
              ? `${winner.winnerName} won ${winner.itemTitle} with $${winner.winningBid}.`
              : `${winner.itemTitle} received no bids.`}</p>
            <button className="btn black" onClick={() => setWinner(null)}>Continue</button>
            <button className="btn black" onClick={() => { setWinner(null); exit(); }}>{exitLabel}</button>
          </div>
        </div>
      )}

      {ended && (
        <div className="modal">
          <div className="winner" role="alertdialog" aria-label="Auction ended">
            <h2>Auction ended</h2>
            <p>The host has ended this auction. Taking you home.</p>
            <button className="btn black" onClick={() => navigate("/")}>Go home</button>
          </div>
        </div>
      )}

      {confirmEnd && (
        <div className="modal">
          <div className="winner" role="alertdialog" aria-label="End auction">
            <h2>End auction?</h2>
            <p>{item?.status === "active" || paused ? `${item.title} will be closed as unsold. ` : ""}Everyone will leave the room.</p>
            <button className="btn black" onClick={endAuction}>End auction</button>
            <button className="btn black" onClick={() => setConfirmEnd(false)}>Cancel</button>
          </div>
        </div>
      )}
    </main>
  );
}
