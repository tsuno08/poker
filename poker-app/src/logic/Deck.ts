import { type Card, SUITS, RANKS } from "./Card";

/**
 * ポーカーのデッキを表現するクラス。
 */
export class Deck {
  private cards: Card[];

  /**
   * 新しいデッキのインスタンスを作成します。
   * デッキは自動的に52枚のカードで初期化され、シャッフルされます。
   */
  constructor() {
    this.cards = [];
    this.reset();
  }

  /**
   * デッキを52枚のカードで再初期化し、シャッフルします。
   */
  public reset(): void {
    this.cards = [];
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        this.cards.push({ suit, rank });
      }
    }
    this.shuffle();
  }

  /**
   * フィッシャー–イェーツのアルゴリズムを使用してデッキをシャッフルします。
   */
  public shuffle(): void {
    let currentIndex = this.cards.length;
    while (currentIndex !== 0) {
      const randomIndex = Math.floor(Math.random() * currentIndex);
      currentIndex--;
      [this.cards[currentIndex], this.cards[randomIndex]] = [
        this.cards[randomIndex],
        this.cards[currentIndex],
      ];
    }
  }

  /**
   * デッキから指定された枚数のカードを配ります。
   * @param count 配るカードの枚数。
   * @returns 配られたカードの配列。
   * @throws デッキの残りのカードが不足している場合、エラーをスローします。
   */
  public deal(count: number): Card[] {
    if (this.cards.length < count) {
      throw new Error("Not enough cards in the deck to deal.");
    }
    return this.cards.splice(0, count);
  }

  /**
   * デッキに残っているカードの枚数を返します。
   */
  public get remainingCards(): number {
    return this.cards.length;
  }
}