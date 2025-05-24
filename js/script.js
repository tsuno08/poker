// js/script.js - Core Poker Game Logic

// --- 1. Card and Deck Representation ---

const SUITS = ['Hearts', 'Diamonds', 'Clubs', 'Spades'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King', 'Ace'];
const RANK_VALUES = {
    '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
    'Jack': 11, 'Queen': 12, 'King': 13, 'Ace': 14 // Ace is high by default
};

/**
 * Creates a standard 52-card deck.
 * Each card is an object: { suit: 'Hearts', rank: 'Ace', value: 14, string: 'Ace of Hearts' }
 * @returns {Array<Object>} An array representing the deck of cards.
 */
function createDeck() {
    const deck = [];
    for (const suit of SUITS) {
        for (const rank of RANKS) {
            deck.push({
                suit: suit,
                rank: rank,
                value: RANK_VALUES[rank],
                string: `${rank} of ${suit}`
            });
        }
    }
    return deck;
}

/**
 * Shuffles a deck of cards in place using the Fisher-Yates algorithm.
 * @param {Array<Object>} deck - The deck of cards to shuffle.
 */
function shuffleDeck(deck) {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]]; // Swap elements
    }
}

// --- 2. Hand Evaluation Logic ---

// Helper function to sort cards by value (descending)
function sortCards(cards) {
    return [...cards].sort((a, b) => b.value - a.value);
}

// Helper function to get counts of each rank
function getRankCounts(cards) {
    const counts = {};
    for (const card of cards) {
        counts[card.rank] = (counts[card.rank] || 0) + 1;
    }
    return counts;
}

// Helper function to get counts of each suit
function getSuitCounts(cards) {
    const counts = {};
    for (const card of cards) {
        counts[card.suit] = (counts[card.suit] || 0) + 1;
    }
    return counts;
}

/**
 * Checks for a Royal Flush.
 * A, K, Q, J, 10, all of the same suit.
 * @param {Array<Object>} cards - An array of 7 cards (player + community), pre-sorted by value.
 * @returns {Object|null} - { handName: 'Royal Flush', rankValue: 10, bestCards: [...] } or null.
 */
function isRoyalFlush(cards) {
    const flushCards = isFlush(cards);
    if (flushCards) {
        const sortedFlushCards = sortCards(flushCards.bestCards);
        // Check if the top 5 cards of the flush are A, K, Q, J, 10
        if (
            sortedFlushCards[0].rank === 'Ace' &&
            sortedFlushCards[1].rank === 'King' &&
            sortedFlushCards[2].rank === 'Queen' &&
            sortedFlushCards[3].rank === 'Jack' &&
            sortedFlushCards[4].rank === '10'
        ) {
            return {
                handName: 'Royal Flush',
                rankValue: 10, // Highest rank
                bestCards: sortedFlushCards.slice(0, 5)
            };
        }
    }
    return null;
}

/**
 * Checks for a Straight Flush.
 * Five cards in sequence, all of the same suit.
 * @param {Array<Object>} cards - An array of 7 cards (player + community).
 * @returns {Object|null} - { handName: 'Straight Flush', rankValue: 9, bestCards: [...] } or null.
 */
function isStraightFlush(cards) {
    const suitCounts = getSuitCounts(cards);
    for (const suit in suitCounts) {
        if (suitCounts[suit] >= 5) {
            const suitCards = cards.filter(card => card.suit === suit);
            const straight = isStraight(suitCards, true); // Pass flag to indicate checking within flush
            if (straight) {
                return {
                    handName: 'Straight Flush',
                    rankValue: 9,
                    bestCards: straight.bestCards
                };
            }
        }
    }
    return null;
}

/**
 * Checks for Four of a Kind.
 * Four cards of the same rank.
 * @param {Array<Object>} cards - An array of 7 cards (player + community).
 * @returns {Object|null} - { handName: 'Four of a Kind', rankValue: 8, bestCards: [...] } or null.
 */
function isFourOfAKind(cards) {
    const rankCounts = getRankCounts(cards);
    for (const rank in rankCounts) {
        if (rankCounts[rank] === 4) {
            const fourKindCards = cards.filter(card => card.rank === rank);
            const otherCards = sortCards(cards.filter(card => card.rank !== rank));
            return {
                handName: 'Four of a Kind',
                rankValue: 8,
                bestCards: [...fourKindCards, otherCards[0]] // Four of a kind + highest kicker
            };
        }
    }
    return null;
}

/**
 * Checks for a Full House.
 * Three cards of one rank, and two cards of another rank.
 * @param {Array<Object>} cards - An array of 7 cards (player + community).
 * @returns {Object|null} - { handName: 'Full House', rankValue: 7, bestCards: [...] } or null.
 */
function isFullHouse(cards) {
    const rankCounts = getRankCounts(cards);
    let threeRank = null;
    let twoRank = null;

    const sortedRanksByCount = Object.entries(rankCounts)
        .sort((a, b) => b[1] - a[1] || RANK_VALUES[b[0]] - RANK_VALUES[a[0]]); // Sort by count, then by rank value

    if (sortedRanksByCount.length >= 2) {
        if (sortedRanksByCount[0][1] === 3) {
            threeRank = sortedRanksByCount[0][0];
            // Look for a pair among the remaining
            for (let i = 1; i < sortedRanksByCount.length; i++) {
                if (sortedRanksByCount[i][1] >= 2) {
                    twoRank = sortedRanksByCount[i][0];
                    break;
                }
            }
        } else if (sortedRanksByCount[0][1] > 3) { // e.g. four of a kind, could have three of them as part of full house
             threeRank = sortedRanksByCount[0][0];
             // this case is complex, need to ensure the pair is different.
             // However, FourOfAKind is higher, so this will be caught before.
             // This logic assumes we check hands in decreasing order of strength.
        }


        if (threeRank && twoRank) {
            const threeKindCards = sortCards(cards.filter(card => card.rank === threeRank)).slice(0, 3);
            const twoKindCards = sortCards(cards.filter(card => card.rank === twoRank)).slice(0, 2);
            return {
                handName: 'Full House',
                rankValue: 7,
                bestCards: [...threeKindCards, ...twoKindCards]
            };
        }
    }
    return null;
}

/**
 * Checks for a Flush.
 * Five cards of the same suit, not necessarily in sequence.
 * @param {Array<Object>} cards - An array of 7 cards (player + community).
 * @returns {Object|null} - { handName: 'Flush', rankValue: 6, bestCards: [...] } or null.
 */
function isFlush(cards) {
    const suitCounts = getSuitCounts(cards);
    for (const suit in suitCounts) {
        if (suitCounts[suit] >= 5) {
            const flushCards = sortCards(cards.filter(card => card.suit === suit));
            return {
                handName: 'Flush',
                rankValue: 6,
                bestCards: flushCards.slice(0, 5) // Top 5 cards of the suit
            };
        }
    }
    return null;
}

/**
 * Checks for a Straight.
 * Five cards in sequence (e.g., 5, 6, 7, 8, 9). Ace can be high (A, K, Q, J, 10) or low (A, 2, 3, 4, 5).
 * @param {Array<Object>} cards - An array of cards (can be 5 to 7).
 * @param {boolean} checkingFlush - Internal flag to avoid double-counting Ace in A2345 straight flush.
 * @returns {Object|null} - { handName: 'Straight', rankValue: 5, bestCards: [...] } or null.
 */
function isStraight(cards, checkingFlush = false) {
    const sortedUniqueValueCards = sortCards(
        // Remove duplicate ranks for straight checking, keep highest value for that rank (suit doesn't matter here)
        Object.values(
            cards.reduce((acc, card) => {
                if (!acc[card.rank] || card.value > acc[card.rank].value) {
                    acc[card.rank] = card;
                }
                return acc;
            }, {})
        )
    );

    if (sortedUniqueValueCards.length < 5) return null;

    // Check for Ace-low straight (A, 2, 3, 4, 5)
    // Add Ace as value 1 if Ace exists
    const aceCard = sortedUniqueValueCards.find(c => c.rank === 'Ace');
    let cardsForStraight = [...sortedUniqueValueCards];

    if (aceCard && !checkingFlush) { // Don't add low ace if we are checking for straight flush A-5
        const lowAce = { ...aceCard, value: 1, isLowAce: true }; // Mark it as low ace
        cardsForStraight.push(lowAce);
        cardsForStraight = sortCards(cardsForStraight); // Re-sort with low Ace
         // Remove duplicate Aces (one high, one low) by keeping only one for sequence finding
        cardsForStraight = cardsForStraight.filter((card, index, self) =>
            index === self.findIndex((c) => (
                c.rank === card.rank && c.value === card.value
            )) || (card.isLowAce) // Keep the low ace if present
        );
         cardsForStraight = sortCards(cardsForStraight); // Re-sort
    }


    for (let i = 0; i <= cardsForStraight.length - 5; i++) {
        const potentialStraight = cardsForStraight.slice(i, i + 5);
        let isSeq = true;
        for (let j = 0; j < potentialStraight.length - 1; j++) {
            if (potentialStraight[j].value !== potentialStraight[j + 1].value + 1) {
                // Special case for A, 5, 4, 3, 2 (Ace is high, but forms low straight)
                if (potentialStraight[j].rank === 'Ace' && potentialStraight[j+1].rank === '5' && j===0) {
                    // Check A,5,4,3,2 specifically if original Ace was high
                    const ace = potentialStraight[0];
                    const five = potentialStraight[1];
                    const four = potentialStraight.find(c => c.value === 4 && c.rank === '4');
                    const three = potentialStraight.find(c => c.value === 3 && c.rank === '3');
                    const two = potentialStraight.find(c => c.value === 2 && c.rank === '2');
                    if (ace && five && four && three && two && !ace.isLowAce) { // Ensure we are not double counting A-5 from lowAce logic
                         const lowStraightCards = [ace,five,four,three,two].map(c => {
                            if (c.rank === 'Ace') return {...c, originalValue: c.value, value: 5}; // Temp value for sorting
                            return c;
                        });
                        // Need to get the actual cards from the original hand that match these ranks/suits
                        const originalCardsForLowStraight = [];
                        const ranksForLowStraight = ['Ace', '5', '4', '3', '2'];
                        const tempSortedOriginals = sortCards(cards);

                        for(const rank of ranksForLowStraight) {
                            const foundCard = tempSortedOriginals.find(c => c.rank === rank);
                            if (foundCard) originalCardsForLowStraight.push(foundCard);
                        }
                        if (originalCardsForLowStraight.length === 5) {
                             return {
                                handName: 'Straight',
                                rankValue: 5,
                                bestCards: sortCards(originalCardsForLowStraight).map(c => c.rank === 'Ace' ? {...c, value: RANK_VALUES['Ace']} : c) // Restore Ace value if modified
                            };
                        }
                    }
                }
                isSeq = false;
                break;
            }
        }
        if (isSeq) {
            return {
                handName: 'Straight',
                rankValue: 5,
                // Restore original Ace value if it was a low ace straight (A,2,3,4,5)
                bestCards: potentialStraight.map(c => c.isLowAce ? {...c, value: RANK_VALUES['Ace'], isLowAce: undefined} : c)
            };
        }
    }
    return null;
}


/**
 * Checks for Three of a Kind.
 * Three cards of the same rank.
 * @param {Array<Object>} cards - An array of 7 cards (player + community).
 * @returns {Object|null} - { handName: 'Three of a Kind', rankValue: 4, bestCards: [...] } or null.
 */
function isThreeOfAKind(cards) {
    const rankCounts = getRankCounts(cards);
    for (const rank in rankCounts) {
        if (rankCounts[rank] === 3) {
            const threeKindCards = cards.filter(card => card.rank === rank);
            const otherCards = sortCards(cards.filter(card => card.rank !== rank)).slice(0, 2); // Highest 2 kickers
            return {
                handName: 'Three of a Kind',
                rankValue: 4,
                bestCards: [...threeKindCards, ...otherCards]
            };
        }
    }
    return null;
}

/**
 * Checks for Two Pair.
 * Two cards of one rank, and two cards of another rank.
 * @param {Array<Object>} cards - An array of 7 cards (player + community).
 * @returns {Object|null} - { handName: 'Two Pair', rankValue: 3, bestCards: [...] } or null.
 */
function isTwoPair(cards) {
    const rankCounts = getRankCounts(cards);
    const pairs = [];
    for (const rank in rankCounts) {
        if (rankCounts[rank] === 2) {
            pairs.push(rank);
        }
    }

    if (pairs.length >= 2) {
        // Sort pairs by rank value (highest pair first)
        pairs.sort((a, b) => RANK_VALUES[b] - RANK_VALUES[a]);
        const highPairRank = pairs[0];
        const lowPairRank = pairs[1];

        const highPairCards = sortCards(cards.filter(card => card.rank === highPairRank)).slice(0,2);
        const lowPairCards = sortCards(cards.filter(card => card.rank === lowPairRank)).slice(0,2);

        const kickerCandidates = cards.filter(card => card.rank !== highPairRank && card.rank !== lowPairRank);
        const kicker = sortCards(kickerCandidates).slice(0, 1);

        return {
            handName: 'Two Pair',
            rankValue: 3,
            bestCards: [...highPairCards, ...lowPairCards, ...kicker]
        };
    }
    return null;
}

/**
 * Checks for One Pair.
 * Two cards of the same rank.
 * @param {Array<Object>} cards - An array of 7 cards (player + community).
 * @returns {Object|null} - { handName: 'One Pair', rankValue: 2, bestCards: [...] } or null.
 */
function isOnePair(cards) {
    const rankCounts = getRankCounts(cards);
    for (const rank in rankCounts) {
        if (rankCounts[rank] === 2) {
            const pairCards = cards.filter(card => card.rank === rank);
            const otherCards = sortCards(cards.filter(card => card.rank !== rank)).slice(0, 3); // Highest 3 kickers
            return {
                handName: 'One Pair',
                rankValue: 2,
                bestCards: [...pairCards, ...otherCards]
            };
        }
    }
    return null;
}

/**
 * Gets the High Card hand.
 * If no other hand is made, the hand is valued by its highest card.
 * @param {Array<Object>} cards - An array of 7 cards (player + community).
 * @returns {Object} - { handName: 'High Card', rankValue: 1, bestCards: [...] }.
 */
function getHighCard(cards) {
    const sorted = sortCards(cards);
    return {
        handName: 'High Card',
        rankValue: 1,
        bestCards: sorted.slice(0, 5) // Top 5 cards
    };
}

/**
 * Evaluates a given set of cards (typically 7) and determines the best poker hand.
 * @param {Array<Object>} allCards - An array of cards (e.g., 2 player cards + 5 community cards).
 * @returns {Object} - An object describing the best hand found
 * (e.g., { handName: 'Straight Flush', rankValue: 9, bestCards: [...] }).
 */
function evaluateHand(allCards) {
    if (!allCards || allCards.length < 5) {
        // Not enough cards to form a poker hand.
        // Depending on game rules, might return an error or a very low ranking.
        // For robustness, let's assume at least 5 cards are needed.
        // If fewer, could return a partial hand or default to high card of what's available.
        // For now, let's ensure it can handle cases with fewer than 7 but at least 5.
        if (allCards && allCards.length > 0) return getHighCard(allCards);
        return { handName: 'Invalid Hand', rankValue: 0, bestCards: [] };
    }

    // Hand evaluation functions should be called in order of strength (highest to lowest)
    const handCheckers = [
        isRoyalFlush,
        isStraightFlush,
        isFourOfAKind,
        isFullHouse,
        isFlush,
        isStraight,
        isThreeOfAKind,
        isTwoPair,
        isOnePair,
        getHighCard // Always returns a hand
    ];

    for (const check of handCheckers) {
        const result = check(allCards);
        if (result) {
            // Ensure bestCards are sorted for consistent comparison later
            // This is particularly important if multiple players have the same hand type (e.g. two players with a Flush)
            // The individual card values then determine the winner.
            result.bestCards = sortCards(result.bestCards);
            // Ensure Ace value is correctly set for A-5 straights if it was modified
            if (result.handName === 'Straight' || result.handName === 'Straight Flush') {
                const ace = result.bestCards.find(c => c.rank === 'Ace');
                const five = result.bestCards.find(c => c.rank === '5');
                if (ace && five && result.bestCards.some(c => c.rank === '2' && c.value === 2) && result.bestCards.some(c => c.rank === '3' && c.value === 3) && result.bestCards.some(c => c.rank === '4' && c.value === 4) ) {
                    // It's an A-5 straight, ensure Ace is valued as 5 for ranking purposes within straights, but high for display
                    // The primary sorting is by value, which for Ace is 14.
                    // For A-5 straight, the highest card is '5' for comparison with other straights.
                    // However, `bestCards` should represent the actual cards.
                    // The `rankValue` of the hand type itself is the primary differentiator.
                    // Kicker comparison (within `bestCards`) will handle ties.
                }
            }

            return result;
        }
    }
    // Should not be reached if getHighCard is always last
    return { handName: 'Error', rankValue: 0, bestCards: [] };
}


// --- 3. Basic Game Flow Stubs ---

/**
 * Deals cards from the deck to players.
 * (Stub for now)
 * @param {Array<Object>} deck - The shuffled deck of cards.
 * @param {number} numPlayers - The number of players to deal to.
 * @param {number} numCardsPerPlayer - The number of cards to deal to each player.
 * @returns {Array<Array<Object>>} An array of hands, where each hand is an array of cards.
 */
function dealCards(deck, numPlayers, numCardsPerPlayer) {
    console.log(`Dealing ${numCardsPerPlayer} cards to ${numPlayers} players.`);
    const playersHands = [];
    if (deck.length < numPlayers * numCardsPerPlayer) {
        console.error("Not enough cards in deck to deal.");
        return playersHands;
    }
    for (let i = 0; i < numPlayers; i++) {
        playersHands.push([]);
    }
    for (let cardNum = 0; cardNum < numCardsPerPlayer; cardNum++) {
        for (let playerNum = 0; playerNum < numPlayers; playerNum++) {
            playersHands[playerNum].push(deck.pop());
        }
    }
    return playersHands;
}

/**
 * Manages a round of betting.
 * (Stub for now)
 */
function manageBettingRound() {
    console.log("Managing betting round...");
    // This will involve player actions: bet, check, raise, fold
    // And updating the pot.
}

/**
 * Determines the winner(s) from a list of players and their hands.
 * (Stub for now)
 * @param {Array<Object>} players - Array of player objects, each with an evaluated hand.
 *                                 e.g., [{ id: 'player1', handDetails: { handName: 'Flush', ... } }, ...]
 * @returns {Array<Object>} An array of winning player(s) (can be a split pot).
 */
function determineWinner(players) {
    console.log("Determining winner...");
    if (!players || players.length === 0) return [];
    if (players.length === 1) return players; // Only one player left

    // Sort players by hand rank, then by high card kickers
    players.sort((a, b) => {
        if (b.handDetails.rankValue !== a.handDetails.rankValue) {
            return b.handDetails.rankValue - a.handDetails.rankValue;
        }
        // Same hand rank, compare kickers (bestCards are sorted high to low)
        for (let i = 0; i < a.handDetails.bestCards.length; i++) {
            if (b.handDetails.bestCards[i].value !== a.handDetails.bestCards[i].value) {
                return b.handDetails.bestCards[i].value - a.handDetails.bestCards[i].value;
            }
        }
        return 0; // Exact tie
    });

    const winners = [players[0]];
    for (let i = 1; i < players.length; i++) {
        if (players[i].handDetails.rankValue === winners[0].handDetails.rankValue) {
            let tie = true;
            for (let j = 0; j < players[i].handDetails.bestCards.length; j++) {
                if (players[i].handDetails.bestCards[j].value !== winners[0].handDetails.bestCards[j].value) {
                    tie = false;
                    break;
                }
            }
            if (tie) {
                winners.push(players[i]);
            } else {
                break; // Next player has a lower hand
            }
        } else {
            break; // Next player has a lower hand rank
        }
    }
    return winners;
}

/**
 * Manages the pot.
 * (Stub for now)
 */
function managePot() {
    console.log("Managing pot...");
    // This will involve collecting bets, calculating side pots, and distributing winnings.
}


// Example Usage (for testing in console, remove or comment out for production)
/*
const testDeck = createDeck();
shuffleDeck(testDeck);

const communityCards = [testDeck.pop(), testDeck.pop(), testDeck.pop(), testDeck.pop(), testDeck.pop()];
const player1Hand = [testDeck.pop(), testDeck.pop()];
const player2Hand = [testDeck.pop(), testDeck.pop()];

console.log("Community Cards:", communityCards.map(c => c.string));
console.log("Player 1 Hand:", player1Hand.map(c => c.string));
console.log("Player 2 Hand:", player2Hand.map(c => c.string));

const player1FullHand = [...player1Hand, ...communityCards];
const player2FullHand = [...player2Hand, ...communityCards];

const p1Eval = evaluateHand(player1FullHand);
const p2Eval = evaluateHand(player2FullHand);

console.log("Player 1 Evaluation:", p1Eval.handName, p1Eval.bestCards.map(c=>c.string));
console.log("Player 2 Evaluation:", p2Eval.handName, p2Eval.bestCards.map(c=>c.string));

const playersForWinnerDet = [
    { id: 'Player 1', handDetails: p1Eval },
    { id: 'Player 2', handDetails: p2Eval }
];
const winners = determineWinner(playersForWinnerDet);
console.log("Winner(s):", winners.map(w => w.id));

// Test specific hands
const royalFlushHand = [
    { suit: 'Hearts', rank: 'Ace', value: 14, string: 'Ace of Hearts' },
    { suit: 'Hearts', rank: 'King', value: 13, string: 'King of Hearts' },
    { suit: 'Hearts', rank: 'Queen', value: 12, string: 'Queen of Hearts' },
    { suit: 'Hearts', rank: 'Jack', value: 11, string: 'Jack of Hearts' },
    { suit: 'Hearts', rank: '10', value: 10, string: '10 of Hearts' },
    { suit: 'Clubs', rank: '2', value: 2, string: '2 of Clubs' },
    { suit: 'Diamonds', rank: '3', value: 3, string: '3 of Diamonds' },
];
console.log("Royal Flush Test:", evaluateHand(royalFlushHand));

const straightFlushHand = [
    { suit: 'Spades', rank: '9', value: 9, string: '9 of Spades' },
    { suit: 'Spades', rank: '8', value: 8, string: '8 of Spades' },
    { suit: 'Spades', rank: '7', value: 7, string: '7 of Spades' },
    { suit: 'Spades', rank: '6', value: 6, string: '6 of Spades' },
    { suit: 'Spades', rank: '5', value: 5, string: '5 of Spades' },
    { suit: 'Clubs', rank: 'King', value: 13, string: 'King of Clubs' },
    { suit: 'Diamonds', rank: 'Ace', value: 14, string: 'Ace of Diamonds' },
];
console.log("Straight Flush Test:", evaluateHand(straightFlushHand));


const fourOfAKindHand = [
    { suit: 'Hearts', rank: '7', value: 7, string: '7 of Hearts' },
    { suit: 'Diamonds', rank: '7', value: 7, string: '7 of Diamonds' },
    { suit: 'Clubs', rank: '7', value: 7, string: '7 of Clubs' },
    { suit: 'Spades', rank: '7', value: 7, string: '7 of Spades' },
    { suit: 'Hearts', rank: 'Ace', value: 14, string: 'Ace of Hearts' },
    { suit: 'Clubs', rank: '2', value: 2, string: '2 of Clubs' },
    { suit: 'Diamonds', rank: '3', value: 3, string: '3 of Diamonds' },
];
console.log("Four of a Kind Test:", evaluateHand(fourOfAKindHand));


const fullHouseHand = [
    { suit: 'Hearts', rank: 'King', value: 13, string: 'King of Hearts' },
    { suit: 'Diamonds', rank: 'King', value: 13, string: 'King of Diamonds' },
    { suit: 'Clubs', rank: 'King', value: 13, string: 'King of Clubs' },
    { suit: 'Spades', rank: '5', value: 5, string: '5 of Spades' },
    { suit: 'Hearts', rank: '5', value: 5, string: '5 of Hearts' },
    { suit: 'Clubs', rank: '2', value: 2, string: '2 of Clubs' },
    { suit: 'Diamonds', rank: 'Jack', value: 11, string: 'Jack of Diamonds' },
];
console.log("Full House Test:", evaluateHand(fullHouseHand));

const flushHand = [
    { suit: 'Diamonds', rank: 'Ace', value: 14, string: 'Ace of Diamonds' },
    { suit: 'Diamonds', rank: '7', value: 7, string: '7 of Diamonds' },
    { suit: 'Diamonds', rank: '5', value: 5, string: '5 of Diamonds' },
    { suit: 'Diamonds', rank: '3', value: 3, string: '3 of Diamonds' },
    { suit: 'Diamonds', rank: '2', value: 2, string: '2 of Diamonds' },
    { suit: 'Clubs', rank: 'King', value: 13, string: 'King of Clubs' },
    { suit: 'Hearts', rank: 'Queen', value: 12, string: 'Queen of Hearts' },
];
console.log("Flush Test:", evaluateHand(flushHand));

const straightHand_AceHigh = [
    { suit: 'Hearts', rank: 'Ace', value: 14, string: 'Ace of Hearts' },
    { suit: 'Diamonds', rank: 'King', value: 13, string: 'King of Diamonds' },
    { suit: 'Clubs', rank: 'Queen', value: 12, string: 'Queen of Clubs' },
    { suit: 'Spades', rank: 'Jack', value: 11, string: 'Jack of Spades' },
    { suit: 'Hearts', rank: '10', value: 10, string: '10 of Hearts' },
    { suit: 'Clubs', rank: '2', value: 2, string: '2 of Clubs' },
    { suit: 'Diamonds', rank: '3', value: 3, string: '3 of Diamonds' },
];
console.log("Straight Test (Ace High):", evaluateHand(straightHand_AceHigh));

const straightHand_AceLow = [
    { suit: 'Hearts', rank: 'Ace', value: 14, string: 'Ace of Hearts' },
    { suit: 'Diamonds', rank: '2', value: 2, string: '2 of Diamonds' },
    { suit: 'Clubs', rank: '3', value: 3, string: '3 of Clubs' },
    { suit: 'Spades', rank: '4', value: 4, string: '4 of Spades' },
    { suit: 'Hearts', rank: '5', value: 5, string: '5 of Hearts' },
    { suit: 'Clubs', rank: 'King', value: 13, string: 'King of Clubs' },
    { suit: 'Diamonds', rank: 'Queen', value: 12, string: 'Queen of Diamonds' },
];
console.log("Straight Test (Ace Low):", evaluateHand(straightHand_AceLow));
const straightHand_AceLowSF = [ // A2345 suited
    { suit: 'Hearts', rank: 'Ace', value: 14, string: 'Ace of Hearts' },
    { suit: 'Hearts', rank: '2', value: 2, string: '2 of Hearts' },
    { suit: 'Hearts', rank: '3', value: 3, string: '3 of Hearts' },
    { suit: 'Hearts', rank: '4', value: 4, string: '4 of Hearts' },
    { suit: 'Hearts', rank: '5', value: 5, string: '5 of Hearts' },
    { suit: 'Clubs', rank: 'King', value: 13, string: 'King of Clubs' },
    { suit: 'Diamonds', rank: 'Queen', value: 12, string: 'Queen of Diamonds' },
];
console.log("Straight Flush Test (Ace Low 'Steel Wheel'):", evaluateHand(straightHand_AceLowSF));


const threeOfAKindHand = [
    { suit: 'Hearts', rank: 'Jack', value: 11, string: 'Jack of Hearts' },
    { suit: 'Diamonds', rank: 'Jack', value: 11, string: 'Jack of Diamonds' },
    { suit: 'Clubs', rank: 'Jack', value: 11, string: 'Jack of Clubs' },
    { suit: 'Spades', rank: '5', value: 5, string: '5 of Spades' },
    { suit: 'Hearts', rank: 'Ace', value: 14, string: 'Ace of Hearts' },
    { suit: 'Clubs', rank: '2', value: 2, string: '2 of Clubs' },
    { suit: 'Diamonds', rank: 'King', value: 13, string: 'King of Diamonds' },
];
console.log("Three of a Kind Test:", evaluateHand(threeOfAKindHand));

const twoPairHand = [
    { suit: 'Hearts', rank: 'Queen', value: 12, string: 'Queen of Hearts' },
    { suit: 'Diamonds', rank: 'Queen', value: 12, string: 'Queen of Diamonds' },
    { suit: 'Clubs', rank: '8', value: 8, string: '8 of Clubs' },
    { suit: 'Spades', rank: '8', value: 8, string: '8 of Spades' },
    { suit: 'Hearts', rank: 'Ace', value: 14, string: 'Ace of Hearts' },
    { suit: 'Clubs', rank: '2', value: 2, string: '2 of Clubs' },
    { suit: 'Diamonds', rank: '3', value: 3, string: '3 of Diamonds' },
];
console.log("Two Pair Test:", evaluateHand(twoPairHand));

const onePairHand = [
    { suit: 'Hearts', rank: '9', value: 9, string: '9 of Hearts' },
    { suit: 'Diamonds', rank: '9', value: 9, string: '9 of Diamonds' },
    { suit: 'Clubs', rank: 'Ace', value: 14, string: 'Ace of Clubs' },
    { suit: 'Spades', rank: 'King', value: 13, string: 'King of Spades' },
    { suit: 'Hearts', rank: 'Queen', value: 12, string: 'Queen of Hearts' },
    { suit: 'Clubs', rank: '2', value: 2, string: '2 of Clubs' },
    { suit: 'Diamonds', rank: '5', value: 5, string: '5 of Diamonds' },
];
console.log("One Pair Test:", evaluateHand(onePairHand));

const highCardHand = [
    { suit: 'Hearts', rank: 'Ace', value: 14, string: 'Ace of Hearts' },
    { suit: 'Diamonds', rank: 'Jack', value: 11, string: 'Jack of Diamonds' },
    { suit: 'Clubs', rank: '9', value: 9, string: '9 of Clubs' },
    { suit: 'Spades', rank: '5', value: 5, string: '5 of Spades' },
    { suit: 'Hearts', rank: '3', value: 3, string: '3 of Hearts' },
    { suit: 'Clubs', rank: '2', value: 2, string: '2 of Clubs' },
    { suit: 'Diamonds', rank: '7', value: 7, string: '7 of Diamonds' },
];
console.log("High Card Test:", evaluateHand(highCardHand));

const trickyStraight = [ // K Q J T 9
    {"suit":"Hearts","rank":"King","value":13,"string":"King of Hearts"},
    {"suit":"Diamonds","rank":"Queen","value":12,"string":"Queen of Diamonds"},
    {"suit":"Clubs","rank":"Jack","value":11,"string":"Jack of Clubs"},
    {"suit":"Spades","rank":"10","value":10,"string":"10 of Spades"},
    {"suit":"Hearts","rank":"9","value":9,"string":"9 of Hearts"},
    {"suit":"Spades","rank":"2","value":2,"string":"2 of Spades"},
    {"suit":"Clubs","rank":"4","value":4,"string":"4 of Clubs"}
];
console.log("Tricky Straight (K Q J T 9):", evaluateHand(trickyStraight));

const trickyStraight2_A5432 = [ // A 5 4 3 2
    {"suit":"Hearts","rank":"Ace","value":14,"string":"Ace of Hearts"},
    {"suit":"Diamonds","rank":"5","value":5,"string":"5 of Diamonds"},
    {"suit":"Clubs","rank":"4","value":4,"string":"4 of Clubs"},
    {"suit":"Spades","rank":"3","value":3,"string":"3 of Spades"},
    {"suit":"Hearts","rank":"2","value":2,"string":"2 of Hearts"},
    {"suit":"Spades","rank":"King","value":13,"string":"King of Spades"},
    {"suit":"Clubs","rank":"Queen","value":12,"string":"Queen of Clubs"}
];
console.log("Tricky Straight 2 (A 5 4 3 2):", evaluateHand(trickyStraight2_A5432));

const fullHouseTricky = [
    { suit: 'Hearts', rank: '7', value: 7, string: '7 of Hearts' },
    { suit: 'Diamonds', rank: '7', value: 7, string: '7 of Diamonds' },
    { suit: 'Clubs', rank: '7', value: 7, string: '7 of Clubs' },
    { suit: 'Spades', rank: '5', value: 5, string: '5 of Spades' },
    { suit: 'Hearts', rank: '5', value: 5, string: '5 of Hearts' },
    { suit: 'Diamonds', rank: 'King', value: 13, string: 'King of Diamonds'},
    { suit: 'Spades', rank: 'King', value: 13, string: 'King of Spades'}
]; // 777 KK 55 -> should be 777KK
console.log("Full House Tricky (three of one, two pairs):", evaluateHand(fullHouseTricky));

const twoPairWithThreeOfAKind = [ // Player has 777 K K Q J -> should be Three of a Kind, not Two Pair
    { suit: 'Hearts', rank: '7', value: 7, string: '7 of Hearts' },
    { suit: 'Diamonds', rank: '7', value: 7, string: '7 of Diamonds' },
    { suit: 'Clubs', rank: '7', value: 7, string: '7 of Clubs' },
    { suit: 'Spades', rank: 'King', value: 13, string: 'King of Spades' },
    { suit: 'Hearts', rank: 'King', value: 13, string: 'King of Hearts' },
    { suit: 'Diamonds', rank: 'Queen', value: 12, string: 'Queen of Diamonds'},
    { suit: 'Spades', rank: 'Jack', value: 11, string: 'Jack of Spades'}
];
console.log("Two Pair with Three of a Kind:", evaluateHand(twoPairWithThreeOfAKind));
*/
// End of js/script.js


// --- 4. UI Interaction and Game Management ---

// DOM Elements
const communityCardsContainer = document.getElementById('community-cards');
const player1Area = document.getElementById('player1');
const player2Area = document.getElementById('player2'); // Assuming player IDs match HTML
const player1NameDisplay = player1Area.querySelector('.player-name');
const player1ChipsDisplay = player1Area.querySelector('.chip-count');
const player1CardsContainer = player1Area.querySelector('.player-cards');
const player2NameDisplay = player2Area.querySelector('.player-name');
const player2ChipsDisplay = player2Area.querySelector('.chip-count');
const player2CardsContainer = player2Area.querySelector('.player-cards');

const potAmountDisplay = document.getElementById('pot-amount');
const betAmountInput = document.getElementById('bet-amount');
const btnBet = document.getElementById('btn-bet');
const btnCheck = document.getElementById('btn-check');
const btnFold = document.getElementById('btn-fold');
const gameMessageDisplay = document.createElement('div'); // Will add this to the UI
gameMessageDisplay.id = 'game-message';
gameMessageDisplay.style.textAlign = 'center';
gameMessageDisplay.style.width = '100%';
gameMessageDisplay.style.marginTop = '20px';
gameMessageDisplay.style.color = 'white';
gameMessageDisplay.style.fontSize = '1.1em';
document.getElementById('game-controls').insertAdjacentElement('beforebegin', gameMessageDisplay);


// Game State Variables
let deck = [];
let players = [];
let communityCards = [];
let pot = 0;
let currentPlayerIndex = 0;
let currentBet = 0; // The highest bet in the current round players need to match or raise
let currentDealerIndex = 0;
const NUM_PLAYERS = 2; // For now, fixed at 2

/**
 * Creates a visual card element.
 * @param {Object} card - Card object { suit, rank, string }
 * @param {boolean} isHidden - If true, card back is shown.
 * @returns {HTMLElement} The card element.
 */
function createCardElement(card, isHidden = false) {
    const cardDiv = document.createElement('div');
    cardDiv.classList.add('card-placeholder'); // Base class with initial (hidden) animation state
    // The .dealt class will be added after insertion to trigger the transition

    if (isHidden) {
        cardDiv.textContent = 'Poker'; // Placeholder for card back
        cardDiv.style.backgroundColor = 'red'; // Typical card back color
        cardDiv.style.color = 'white';
        // Even hidden cards should get the dealt animation for consistency if they appear "dealt"
    } else {
        // Simple text representation, e.g., "AH" for Ace of Hearts, "KS" for King of Spades
        const rankShort = card.rank.length > 2 ? card.rank[0] : card.rank; // J, Q, K, A, 10, or 2-9
        const suitSymbol = { 'Hearts': '♥', 'Diamonds': '♦', 'Clubs': '♣', 'Spades': '♠' }[card.suit];
        cardDiv.textContent = `${rankShort}${suitSymbol}`;
        cardDiv.style.backgroundColor = 'white';
        cardDiv.style.color = (card.suit === 'Hearts' || card.suit === 'Diamonds') ? 'red' : 'black';
        cardDiv.title = card.string; // Show full card name on hover
    }
    return cardDiv;
}

/**
 * Renders player cards in their designated HTML area.
 * @param {Object} player - The player object.
 * @param {boolean} hide - Whether to hide the cards (show card back).
 */
function renderPlayerCards(player, hide = true) {
    const playerCardsContainer = document.getElementById(`player${player.id + 1}`).querySelector('.player-cards');
    playerCardsContainer.innerHTML = ''; // Clear previous cards

    if (player.folded) {
        const foldedText = document.createElement('p');
        foldedText.textContent = 'FOLDED';
        foldedText.style.color = 'grey';
        playerCardsContainer.appendChild(foldedText);
        return;
    }

    player.hand.forEach((card, index) => {
        // For this task, Player 1's cards are shown for testing, Player 2's are hidden unless game over
        const isHidden = player.id !== 0 && hide; // Hide if not player 0 (Player 1)
        const cardElement = createCardElement(card, isHidden);
        playerCardsContainer.appendChild(cardElement);
        // Trigger animation
        setTimeout(() => cardElement.classList.add('dealt'), 50 + index * 100); // Stagger appearance slightly
    });
     // Fill with empty placeholders if fewer than 2 cards (e.g. before dealing)
    for (let i = player.hand.length; i < 2; i++) {
        const placeholderElement = createCardElement({}, true);
        playerCardsContainer.appendChild(placeholderElement);
        setTimeout(() => placeholderElement.classList.add('dealt'), 50 + i * 100);
    }
}

/**
 * Renders community cards.
 */
function renderCommunityCards() {
    communityCardsContainer.innerHTML = '';
    communityCards.forEach((card, index) => {
        const cardElement = createCardElement(card, false);
        communityCardsContainer.appendChild(cardElement);
        // Trigger animation
        setTimeout(() => cardElement.classList.add('dealt'), 50 + index * 100); // Stagger appearance
    });
    // Fill with empty placeholders
    for (let i = communityCards.length; i < 5; i++) {
        const placeholder = document.createElement('div');
        placeholder.classList.add('card-placeholder'); // Base class
        communityCardsContainer.appendChild(placeholder);
        // Optionally animate these placeholders if they represent "future" cards
        setTimeout(() => placeholder.classList.add('dealt'), 50 + i * 100);
    }
}

/**
 * Helper function to apply a temporary CSS class for feedback.
 * @param {HTMLElement} element - The DOM element to apply the class to.
 * @param {string} className - The CSS class to apply.
 * @param {number} duration - How long the class should be applied, in milliseconds.
 */
function applyTemporaryHighlight(element, className, duration = 300) {
    if (!element) return;
    element.classList.add(className);
    setTimeout(() => {
        element.classList.remove(className);
    }, duration);
}


/**
 * Updates player names, chip counts, and current bets on the UI.
 */
function updatePlayerInfo() {
    players.forEach(player => {
        const playerArea = document.getElementById(`player${player.id + 1}`);
        if (!playerArea) return;

        playerArea.querySelector('.player-name').textContent = `${player.name} ${player.id === currentDealerIndex ? '(D)' : ''}`;
        playerArea.querySelector('.chip-count').textContent = `Chips: ${player.chips} (Bet: ${player.currentBetInRound})`;

        if (player.id === currentPlayerIndex && !player.folded) {
            playerArea.classList.add('current-player-turn');
        } else {
            playerArea.classList.remove('current-player-turn');
        }

        if (player.folded) {
            playerArea.style.opacity = '0.5';
        } else {
            playerArea.style.opacity = '1';
        }
        // Cards are rendered separately to control their animation timing during dealing phases
        // renderPlayerCards(player, player.id !== 0);
    });
}

/**
 * Updates the pot display on the UI.
 */
function updatePotDisplay() {
    potAmountDisplay.textContent = pot;
}

/**
 * Displays a message to the user.
 * @param {string} message - The message to display.
 */
function updateGameMessage(message) {
    gameMessageDisplay.textContent = message;
    console.log("Game Message:", message);
}


/**
 * Initializes the game state.
 * @param {number} numHumanPlayers - For now, assumes 1 human player (Player 1)
 */
function initGame(numHumanPlayers = 1) {
    deck = createDeck();
    shuffleDeck(deck);

    players = [];
    for (let i = 0; i < NUM_PLAYERS; i++) {
        players.push({
            id: i,
            name: `Player ${i + 1}`,
            hand: [],
            chips: 1000, // Starting chips
            currentBetInRound: 0, // Bet amount in the current betting round
            totalBetInHand: 0, // Total bet in the entire hand (sum of all rounds)
            folded: false,
            isAllIn: false,
            handDetails: null // To store evaluated hand
        });
    }

    communityCards = [];
    pot = 0;
    currentBet = 0; // Minimum bet to call in current round
    currentPlayerIndex = currentDealerIndex; // Player to the left of dealer starts (small blind)
    // For simplicity, let's say player 0 is always dealer first, so player 1 starts.
    // This will be more complex with actual blind rules.
    // currentPlayerIndex = (currentDealerIndex + 1) % NUM_PLAYERS;


    // Deal initial hands (pre-flop)
    // Each player gets 2 cards
    for (let i = 0; i < 2; i++) {
        for (let j = 0; j < NUM_PLAYERS; j++) {
            if (deck.length > 0) {
                players[j].hand.push(deck.pop());
            }
        }
    }

    updatePlayerInfo(); // Update names, chips, turn indicator
    // Initial card rendering with animation
    players.forEach(p => {
        const hideCards = p.id !== 0; // Player 1's cards initially visible for testing
        renderPlayerCards(p, hideCards);
    });
    renderCommunityCards(); // Will render placeholders with animation
    updatePotDisplay();
    updateGameMessage(`New hand! ${players[currentPlayerIndex].name}'s turn. Current bet to call: ${currentBet}`);
    betAmountInput.value = ''; // Clear bet input
}

/**
 * Placeholder for game progression (dealing flop, turn, river, next round).
 */
function progressGame() {
    // Basic check for end of hand (if all but one folded)
    const activePlayers = players.filter(p => !p.folded);
    if (activePlayers.length === 1) {
        handleEndOfHand(activePlayers[0]);
        return;
    }

    // Move to next player
    currentPlayerIndex = (currentPlayerIndex + 1) % NUM_PLAYERS;
    while(players[currentPlayerIndex].folded || players[currentPlayerIndex].isAllIn) {
        currentPlayerIndex = (currentPlayerIndex + 1) % NUM_PLAYERS;
        // TODO: Add check if all remaining players are all-in or have acted, to proceed to next phase (flop/turn/river/showdown)
    }

    // Check if betting round is over (e.g., all active players have bet the same amount or folded)
    // This is a simplified check. Real poker needs to track who has acted and if bets are matched.
    let roundOver = true;
    let highestBetInRound = 0;
    activePlayers.forEach(p => {
        if(p.currentBetInRound > highestBetInRound) highestBetInRound = p.currentBetInRound;
    });
    currentBet = highestBetInRound; // Update currentBet to the highest bet made so far in this round

    for(const player of activePlayers) {
        if (player.currentBetInRound < currentBet && !player.isAllIn) {
            roundOver = false; // Someone still needs to act (call, raise, or fold)
            break;
        }
    }


    if (roundOver) {
        // Collect bets into pot at end of betting round
        let collectedThisRound = 0;
        players.forEach(p => {
            if (p.currentBetInRound > 0) {
                pot += p.currentBetInRound;
                collectedThisRound += p.currentBetInRound;
                p.totalBetInHand += p.currentBetInRound;
                p.currentBetInRound = 0;
            }
        });
        if (collectedThisRound > 0) {
            applyTemporaryHighlight(potAmountDisplay, 'highlight');
        }
        currentBet = 0; // Reset for the new betting round
        betAmountInput.value = ''; // Clear bet input
        updatePlayerInfo(); // Update chip displays after bets are collected
        updatePotDisplay();


        // Deal next set of cards
        let cardsDealtThisPhase = 0;
        if (communityCards.length === 0) { // Flop
            for(let i=0; i<3; i++) if(deck.length > 0) communityCards.push(deck.pop());
            cardsDealtThisPhase = 3;
            updateGameMessage("Flop dealt. New betting round.");
            currentPlayerIndex = (currentDealerIndex + 1) % NUM_PLAYERS;
             while(players[currentPlayerIndex].folded || players[currentPlayerIndex].isAllIn) {
                currentPlayerIndex = (currentPlayerIndex + 1) % NUM_PLAYERS; // Basic turn logic
            }
        } else if (communityCards.length === 3) { // Turn
            if(deck.length > 0) communityCards.push(deck.pop());
            cardsDealtThisPhase = 1;
            updateGameMessage("Turn dealt. New betting round.");
             currentPlayerIndex = (currentDealerIndex + 1) % NUM_PLAYERS;
             while(players[currentPlayerIndex].folded || players[currentPlayerIndex].isAllIn) {
                currentPlayerIndex = (currentPlayerIndex + 1) % NUM_PLAYERS;
            }
        } else if (communityCards.length === 4) { // River
            if(deck.length > 0) communityCards.push(deck.pop());
            cardsDealtThisPhase = 1;
            updateGameMessage("River dealt. Final betting round.");
             currentPlayerIndex = (currentDealerIndex + 1) % NUM_PLAYERS;
             while(players[currentPlayerIndex].folded || players[currentPlayerIndex].isAllIn) {
                currentPlayerIndex = (currentPlayerIndex + 1) % NUM_PLAYERS;
            }
        } else { // Showdown
            handleShowdown();
            return;
        }
        renderCommunityCards(); // This will now handle animation for newly dealt cards
    }

    updatePlayerInfo(); // To update turn indicator and other info
    updatePotDisplay();
    if (!gameMessageDisplay.textContent.includes("wins") && !gameMessageDisplay.textContent.includes("Split pot")) {
         updateGameMessage(`${players[currentPlayerIndex].name}'s turn. Bet to call: ${Math.max(0, currentBet - players[currentPlayerIndex].currentBetInRound)}`);
    }
}

function handleEndOfHand(winner) {
    updateGameMessage(`${winner.name} wins ${pot} chips!`);
    winner.chips += pot;
    applyTemporaryHighlight(document.getElementById(`player${winner.id + 1}`).querySelector('.chip-count'), 'highlight');
    pot = 0;

    // Reveal all cards at end of hand with animation
    players.forEach(p => {
        // Only re-render if cards were hidden or player was folded (to reveal)
        if (p.id === 0 || p.folded || player2CardsContainer.querySelectorAll('.dealt[style*="background-color: red"]').length > 0 ) { // Check if p2 cards are hidden
             renderPlayerCards(p, false); // Reveal all cards
        }
    });
    renderCommunityCards(); // Ensure community cards are visible and animated if they weren't fully

    updatePlayerInfo(); // Update chip counts, remove (Turn) indicators
    updatePotDisplay();
    applyTemporaryHighlight(potAmountDisplay, 'highlight'); // Highlight pot emptying

    // Prepare for next hand
    // Disable game controls until next hand starts
    btnBet.disabled = true;
    btnCheck.disabled = true;
    btnFold.disabled = true;

    setTimeout(() => {
        currentDealerIndex = (currentDealerIndex + 1) % NUM_PLAYERS;
        startGame();
        btnBet.disabled = false;
        btnCheck.disabled = false;
        btnFold.disabled = false;
    }, 5000); // Wait 5 seconds before starting new hand
}

function handleShowdown() {
    // All remaining players reveal hands
    players.forEach(p => {
        if (!p.folded) {
            p.handDetails = evaluateHand([...p.hand, ...communityCards]);
            renderPlayerCards(p, false); // Reveal cards, triggering animation if they were hidden
        }
    });
    // updatePlayerInfo(); // updatePlayerInfo might re-hide cards, ensure it's called strategically or modified

    const activePlayersDetails = players.filter(p => !p.folded).map(p => ({
        id: p.name,
        handDetails: p.handDetails,
        playerRef: p
    }));

    const determinedWinners = determineWinner(activePlayersDetails); // Renamed to avoid conflict
    if (determinedWinners.length === 1) {
        const winner = determinedWinners[0];
        updateGameMessage(`${winner.id} wins with a ${winner.handDetails.handName}! Pot: ${pot}`);
        const winnerPlayerObj = players.find(p => p.name === winner.id);
        if (winnerPlayerObj) {
            winnerPlayerObj.chips += pot;
            applyTemporaryHighlight(document.getElementById(`player${winnerPlayerObj.id + 1}`).querySelector('.chip-count'), 'highlight');
        }
    } else if (determinedWinners.length > 1) {
        const splitAmount = Math.floor(pot / determinedWinners.length);
        let message = "Split pot! Winners: ";
        determinedWinners.forEach(winner => {
            message += `${winner.id} (${winner.handDetails.handName}), `;
            const winnerPlayerObj = players.find(p => p.name === winner.id);
            if (winnerPlayerObj) {
                winnerPlayerObj.chips += splitAmount;
                applyTemporaryHighlight(document.getElementById(`player${winnerPlayerObj.id + 1}`).querySelector('.chip-count'), 'highlight');
            }
        });
        const remainder = pot - (splitAmount * determinedWinners.length);
        if (remainder > 0 && determinedWinners.length > 0) {
            const firstWinnerObj = players.find(p => p.name === determinedWinners[0].id);
            if (firstWinnerObj) firstWinnerObj.chips += remainder;
        }
        updateGameMessage(message.slice(0,-2) + `. Each gets ${splitAmount} chips.`);
    } else {
        updateGameMessage("No winners determined? Or all folded before showdown.");
    }

    pot = 0;
    updatePotDisplay();
    applyTemporaryHighlight(potAmountDisplay, 'highlight'); // Highlight pot emptying
    updatePlayerInfo(); // Update chip counts and remove turn indicators

    // Prepare for next hand
    btnBet.disabled = true;
    btnCheck.disabled = true;
    btnFold.disabled = true;
    setTimeout(() => {
        currentDealerIndex = (currentDealerIndex + 1) % NUM_PLAYERS;
        startGame();
        btnBet.disabled = false;
        btnCheck.disabled = false;
        btnFold.disabled = false;
    }, 7000); // Longer wait for showdown
}


// Event Listeners
btnBet.addEventListener('click', () => {
    const player = players[currentPlayerIndex];
    if (player.folded || player.isAllIn) return;

    applyTemporaryHighlight(player1Area.id === `player${player.id+1}` ? player1Area : player2Area, 'action-feedback');

    const betValue = parseInt(betAmountInput.value);
    if (isNaN(betValue) || betValue <= 0) {
        updateGameMessage("Please enter a valid bet amount.");
        return;
    }
    // Bet must be at least currentBet, or if currentBet is 0, at least a minimum bet (e.g. 10, not implemented yet)
    // Player must have enough chips for the total bet they are making in this round
    const amountToCall = currentBet - player.currentBetInRound;
    const totalBetThisAction = betValue; // The amount player inputs is their total bet for this round

    if (totalBetThisAction < amountToCall && player.chips > totalBetThisAction) { // Cannot bet less than call amount unless all-in
         updateGameMessage(`Invalid bet. Minimum to call is ${amountToCall}. You entered ${betValue} as your total bet for this round.`);
        return;
    }
    if (totalBetThisAction > player.chips) {
        updateGameMessage("Not enough chips to make this bet.");
        return;
    }

    // If player raises, currentBet is updated.
    if (totalBetThisAction > currentBet) {
        currentBet = totalBetThisAction; // This is the new highest bet for this round
        updateGameMessage(`${player.name} raises to ${currentBet}.`);
    } else if (totalBetThisAction === amountToCall) {
        updateGameMessage(`${player.name} calls ${amountToCall}.`);
    } else { // totalBetThisAction < amountToCall, must be all-in
         if (player.chips === totalBetThisAction) { // All-in
            updateGameMessage(`${player.name} is ALL-IN with ${totalBetThisAction}!`);
            player.isAllIn = true;
         } else {
            updateGameMessage(`Invalid bet logic. Bet: ${totalBetThisAction}, Call: ${amountToCall}, Chips: ${player.chips}`);
            return;
         }
    }

    const betPlacedThisAction = totalBetThisAction - player.currentBetInRound;
    player.chips -= betPlacedThisAction;
    player.currentBetInRound += betPlacedThisAction;
    applyTemporaryHighlight(document.getElementById(`player${player.id + 1}`).querySelector('.chip-count'), 'highlight', 300);


    betAmountInput.value = ''; // Clear input
    progressGame();
});

btnCheck.addEventListener('click', () => {
    const player = players[currentPlayerIndex];
    if (player.folded || player.isAllIn) return;

    applyTemporaryHighlight(player1Area.id === `player${player.id+1}` ? player1Area : player2Area, 'action-feedback');

    // Can only check if current bet is 0 or player's current bet matches the round's currentBet
    if (player.currentBetInRound < currentBet) {
        updateGameMessage("Cannot check. You need to call, raise, or fold.");
        return;
    }
    updateGameMessage(`${player.name} checks.`);
    progressGame();
});

btnFold.addEventListener('click', () => {
    const player = players[currentPlayerIndex];
    if (player.folded) return;

    applyTemporaryHighlight(player1Area.id === `player${player.id+1}` ? player1Area : player2Area, 'action-feedback');

    player.folded = true;
    updateGameMessage(`${player.name} folds.`);
    renderPlayerCards(player); // Update UI to show folded status
    progressGame();
});

/**
 * Starts the game.
 */
function startGame() {
    initGame(); // Default 2 players
    // Any other setup to kick off the first hand/round
    updateGameMessage(`Game started! ${players[currentPlayerIndex].name}'s turn.`);
}

// Initialize the game when the script loads
document.addEventListener('DOMContentLoaded', () => {
    // It's better to start the game with a button click, but for now:
    startGame();
});

