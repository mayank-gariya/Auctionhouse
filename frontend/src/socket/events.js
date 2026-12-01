// Event names must match src/sockets/auction.socket.ts in the backend
export const EMIT = {
  JOIN: "join-auction",
  PLACE_BID: "place-bid",
  ITEM_STATUS: "item_status_update",
  NEXT_ITEM: "next-auction-item",
  SELL: "sell_item",
  SET_DURATION: "set_timer_duration",
  END: "end_auction",
};

export const ON = {
  USER_JOINED: "user_joined_broadcast",
  USER_LEFT: "user_left_broadcast",
  BID_UPDATE: "bid_update",
  BID_REJECTED: "bid_rejected",
  TIMER_START: "auction_timer_start",
  TIMER_END: "auction_timer_end",
  WINNER: "auction_winner",
  QUEUE_UPDATED: "queue_updated",
  STATUS_REJECTED: "status_update_rejected",
  NEXT_SELECTED: "next_item_selected",
  NEXT_REJECTED: "next_item_rejected",
  DURATION: "timer_duration_updated",
  DURATION_REJECTED: "timer_duration_rejected",
  JOIN_REJECTED: "join_rejected",
  ENDED: "auction_ended",
};
