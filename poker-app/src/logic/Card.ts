// スート（マーク）の種類を定義
export const SUITS = ["H", "D", "C", "S"] as const;
export type Suit = typeof SUITS[number];

// ランク（数字）の種類を定義
export const RANKS = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "T", // 10
  "J",
  "Q",
  "K",
  "A",
] as const;
export type Rank = typeof RANKS[number];

// カード一枚を表現する型
export interface Card {
  suit: Suit;
  rank: Rank;
}