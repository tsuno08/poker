import { type Card, RANKS } from "./Card";

/**
 * ポーカーの役の名前を定義します。
 */
export const HAND_NAMES = [
  "High Card",
  "One Pair",
  "Two Pair",
  "Three of a Kind",
  "Straight",
  "Flush",
  "Full House",
  "Four of a Kind",
  "Straight Flush",
] as const;
export type HandName = (typeof HAND_NAMES)[number];

/**
 * 役の判定結果を表します。
 * NOTE: 現在は役の名前のみを返しますが、将来的にタイブレーク用の情報（例：ペアのランク）を追加することができます。
 */
export interface HandResult {
  name: HandName;
}

/**
 * カードのランクを数値インデックスに変換し、昇順でソートして返します。
 * @param hand 評価する手札。
 * @returns ソートされたランクのインデックス配列。
 */
const getSortedRankIndices = (hand: Card[]): number[] => {
  return hand.map((card) => RANKS.indexOf(card.rank)).sort((a, b) => a - b);
};

/**
 * 手札がストレートかどうかを判定します。
 * @param sortedRankIndices ソート済みのランクのインデックス配列。
 * @returns ストレートであれば true。
 */
const isStraight = (sortedRankIndices: number[]): boolean => {
  // A-2-3-4-5 (ホイール) のストレートをチェック
  const isWheel =
    sortedRankIndices[0] === 0 && // 2
    sortedRankIndices[1] === 1 && // 3
    sortedRankIndices[2] === 2 && // 4
    sortedRankIndices[3] === 3 && // 5
    sortedRankIndices[4] === 12; // A
  if (isWheel) return true;

  // その他のストレートをチェック
  for (let i = 0; i < sortedRankIndices.length - 1; i++) {
    if (sortedRankIndices[i + 1] - sortedRankIndices[i] !== 1) {
      return false;
    }
  }
  return true;
};

/**
 * 手札がフラッシュかどうかを判定します。
 * @param hand 評価する手札。
 * @returns フラッシュであれば true。
 */
const isFlush = (hand: Card[]): boolean => {
  return hand.every((card) => card.suit === hand[0].suit);
};

/**
 * 手札に含まれる同じランクのカードの枚数を集計します。
 * @param hand 評価する手札。
 * @returns [4, 1] (フォーカード), [3, 2] (フルハウス) のような枚数の配列。
 */
const getRankCounts = (hand: Card[]): number[] => {
  const counts: { [key: string]: number } = {};
  for (const card of hand) {
    counts[card.rank] = (counts[card.rank] || 0) + 1;
  }
  return Object.values(counts).sort((a, b) => b - a);
};

/**
 * 5枚の手札を評価し、ポーカーの役を判定します。
 * @param hand 評価する5枚のカード。
 * @returns 判定結果 (役の名前)。
 */
export function evaluateHand(hand: Card[]): HandResult {
  if (hand.length !== 5) {
    throw new Error("Hand must contain 5 cards.");
  }

  const sortedRankIndices = getSortedRankIndices(hand);
  const flush = isFlush(hand);
  const straight = isStraight(sortedRankIndices);

  if (straight && flush) {
    return { name: "Straight Flush" };
  }

  const rankCounts = getRankCounts(hand);

  if (rankCounts[0] === 4) {
    return { name: "Four of a Kind" };
  }

  if (rankCounts[0] === 3 && rankCounts[1] === 2) {
    return { name: "Full House" };
  }

  if (flush) {
    return { name: "Flush" };
  }

  if (straight) {
    return { name: "Straight" };
  }

  if (rankCounts[0] === 3) {
    return { name: "Three of a Kind" };
  }

  if (rankCounts[0] === 2 && rankCounts[1] === 2) {
    return { name: "Two Pair" };
  }

  if (rankCounts[0] === 2) {
    return { name: "One Pair" };
  }

  return { name: "High Card" };
}