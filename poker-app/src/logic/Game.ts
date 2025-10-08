import { type Card } from "./Card";
import { Deck } from "./Deck";
import { evaluateHand, HAND_NAMES, type HandResult } from "./Hand";

/**
 * ゲームの進行状況を表す状態。
 * - `READY`: ゲーム開始前
 * - `PLAYER_TURN`: プレイヤーのカード交換待ち
 * - `SHOWDOWN`: 勝敗判定後
 */
export type GameState = "READY" | "PLAYER_TURN" | "SHOWDOWN";

/**
 * 勝者を示す。
 */
export type Winner = "player" | "computer" | "tie";

/**
 * ファイブカードドローのゲームロジックを管理するクラス。
 */
export class Game {
  private deck: Deck;
  private _playerHand: Card[];
  private _computerHand: Card[];
  private _gameState: GameState;
  private _winner: Winner | null;
  private _playerHandResult: HandResult | null;
  private _computerHandResult: HandResult | null;

  constructor() {
    this.deck = new Deck();
    this._playerHand = [];
    this._computerHand = [];
    this._gameState = "READY";
    this._winner = null;
    this._playerHandResult = null;
    this._computerHandResult = null;

    this.startNewRound();
  }

  /**
   * 新しいラウンドを開始します。
   */
  public startNewRound(): void {
    this.deck.reset();
    this._playerHand = this.deck.deal(5);
    this._computerHand = this.deck.deal(5);
    this._gameState = "PLAYER_TURN";
    this._winner = null;
    this._playerHandResult = evaluateHand(this._playerHand);
    this._computerHandResult = null; // コンピュータの役は交換後まで隠す
  }

  /**
   * プレイヤーが選択したカードを交換し、ゲームの最終段階（ショーダウン）に進みます。
   * @param indicesToDiscard 交換したいカードのインデックスの配列。
   */
  public playerAction(indicesToDiscard: number[]): void {
    if (this._gameState !== "PLAYER_TURN") {
      throw new Error("Not the player's turn.");
    }
    if (indicesToDiscard.length > 5) {
      throw new Error("Cannot discard more than 5 cards.");
    }

    // プレイヤーのカードを交換
    const newPlayerCards = this.deck.deal(indicesToDiscard.length);
    this._playerHand = this._playerHand
      .filter((_, index) => !indicesToDiscard.includes(index))
      .concat(newPlayerCards);

    // TODO: コンピュータの交換ロジックを実装（今回はシンプルに交換なし）
    // const computerAction = this.decideComputerAction();
    // ...

    // 勝敗判定
    this.determineWinner();
  }

  /**
   * 勝者を決定し、ゲームの状態を更新します。
   */
  private determineWinner(): void {
    this._playerHandResult = evaluateHand(this._playerHand);
    this._computerHandResult = evaluateHand(this._computerHand);

    const playerRank = HAND_NAMES.indexOf(this._playerHandResult.name);
    const computerRank = HAND_NAMES.indexOf(this._computerHandResult.name);

    if (playerRank > computerRank) {
      this._winner = "player";
    } else if (computerRank > playerRank) {
      this._winner = "computer";
    } else {
      // TODO: 役が同じ場合のタイブレーク処理を実装
      this._winner = "tie";
    }

    this._gameState = "SHOWDOWN";
  }

  // --- Getters ---
  get playerHand(): readonly Card[] {
    return this._playerHand;
  }

  get computerHand(): readonly Card[] {
    return this._computerHand;
  }

  get gameState(): GameState {
    return this._gameState;
  }

  get winner(): Winner | null {
    return this._winner;
  }

  get playerHandResult(): HandResult | null {
    return this._playerHandResult;
  }

  get computerHandResult(): HandResult | null {
    return this._computerHandResult;
  }
}