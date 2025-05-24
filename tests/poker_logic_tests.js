// tests/poker_logic_tests.js

// Test Data - Card Objects (shortened for brevity in tests)
// Helper to create card objects easily in tests
const C = (suit, rank) => ({ suit, rank, value: RANK_VALUES[rank], string: `${rank} of ${suit}` });

const PokerTests = {
    // --- Test Deck Creation ---
    testCreateDeck_Size: () => {
        const deck = createDeck();
        assertEquals(deck.length, 52, "Deck should have 52 cards.");
    },

    testCreateDeck_NoDuplicates: () => {
        const deck = createDeck();
        const cardStrings = deck.map(card => card.string);
        const uniqueCardStrings = new Set(cardStrings);
        assertEquals(cardStrings.length, uniqueCardStrings.size, "Deck should have no duplicate cards.");
    },

    testCreateDeck_SuitAndRankDistribution: () => {
        const deck = createDeck();
        const suitCounts = { Hearts: 0, Diamonds: 0, Clubs: 0, Spades: 0 };
        const rankCounts = {};
        RANKS.forEach(r => rankCounts[r] = 0);

        deck.forEach(card => {
            suitCounts[card.suit]++;
            rankCounts[card.rank]++;
        });

        for (const suit in suitCounts) {
            assertEquals(suitCounts[suit], 13, `Should have 13 ${suit}.`);
        }
        for (const rank in rankCounts) {
            assertEquals(rankCounts[rank], 4, `Should have 4 cards of rank ${rank}.`);
        }
    },

    // --- Test Deck Shuffling ---
    testShuffleDeck_MaintainsCards: () => {
        const deck = createDeck();
        const originalDeckCopy = [...deck].map(c => c.string).sort();
        shuffleDeck(deck);
        const shuffledDeckCopy = [...deck].map(c => c.string).sort();

        assertEquals(deck.length, 52, "Shuffled deck should still have 52 cards.");
        assertDeepEquals(shuffledDeckCopy, originalDeckCopy, "Shuffled deck should contain the same cards as the original.");
    },

    testShuffleDeck_IsRandom: () => {
        const deck1 = createDeck();
        const deck2 = createDeck();
        shuffleDeck(deck1);
        shuffleDeck(deck2);
        // It's probabilistic, but highly unlikely two shuffles of a 52-card deck are identical.
        // A more robust test would involve statistical analysis, but this is a basic check.
        assert(JSON.stringify(deck1) !== JSON.stringify(createDeck()), "Shuffled deck should be different from original (ordered) deck.");
        // Could also check deck1 vs deck2, but small chance of collision.
    },

    // --- Test Hand Evaluation Functions ---

    // Royal Flush
    testIsRoyalFlush_Positive: () => {
        const royalFlushHand = [
            C('Hearts', 'Ace'), C('Hearts', 'King'), C('Hearts', 'Queen'), C('Hearts', 'Jack'), C('Hearts', '10'),
            C('Clubs', '2'), C('Diamonds', '3')
        ];
        const result = evaluateHand(royalFlushHand);
        assertEquals(result.handName, 'Royal Flush', "Should be Royal Flush");
        assertEquals(result.rankValue, 10, "Royal Flush rankValue should be 10");
        assertEquals(result.bestCards.length, 5, "Royal Flush bestCards length should be 5");
    },
    testIsRoyalFlush_Negative_Almost: () => {
        const notRoyalFlushHand = [
            C('Hearts', 'Ace'), C('Hearts', 'King'), C('Hearts', 'Queen'), C('Hearts', 'Jack'), C('Hearts', '9'), // Not a 10
            C('Clubs', '2'), C('Diamonds', '3')
        ];
        const result = evaluateHand(notRoyalFlushHand);
        assert(result.handName !== 'Royal Flush', "Should not be Royal Flush (9 instead of 10)");
        assertEquals(result.handName, 'Flush', "Should be a regular Flush");
    },

    // Straight Flush
    testIsStraightFlush_Positive_KingHigh: () => {
        const sfHand = [
            C('Spades', 'King'), C('Spades', 'Queen'), C('Spades', 'Jack'), C('Spades', '10'), C('Spades', '9'),
            C('Hearts', '2'), C('Clubs', '3')
        ];
        const result = evaluateHand(sfHand);
        assertEquals(result.handName, 'Straight Flush', "Should be Straight Flush (K-high)");
        assertEquals(result.rankValue, 9, "Straight Flush rankValue should be 9");
    },
    testIsStraightFlush_Positive_AceLow: () => {
        const sfAceLowHand = [
            C('Diamonds', 'Ace'), C('Diamonds', '2'), C('Diamonds', '3'), C('Diamonds', '4'), C('Diamonds', '5'),
            C('Hearts', 'King'), C('Clubs', 'Queen')
        ];
        const result = evaluateHand(sfAceLowHand);
        assertEquals(result.handName, 'Straight Flush', "Should be Straight Flush (Ace-low)");
        assertEquals(result.bestCards[0].rank, '5', "Ace-low SF highest card for comparison should be 5 (actual card Ace)");
        assertEquals(result.bestCards[4].rank, 'Ace', "Ace-low SF should include Ace");
    },
    testIsStraightFlush_Negative_StraightAndFlushNotSameCards: () => {
        const hand = [ // Straight 7-J hearts, Flush is clubs
            C('Hearts', 'Jack'), C('Hearts', '10'), C('Hearts', '9'), C('Hearts', '8'), C('Hearts', '7'),
            C('Clubs', 'Ace'), C('Clubs', 'King')
        ];
        const community = [
            C('Spades', '2'), C('Diamonds', '3'), C('Clubs', 'Queen'), C('Clubs', 'Jack'), C('Clubs', '5')
        ];
        const result = evaluateHand([...hand, ...community]);
        assert(result.handName !== 'Straight Flush', "Should not be Straight Flush");
        assertEquals(result.handName, 'Flush', "This specific setup should be a Club Flush");
    },


    // Four of a Kind
    testIsFourOfAKind_Positive: () => {
        const fourKindHand = [
            C('Hearts', '7'), C('Diamonds', '7'), C('Clubs', '7'), C('Spades', '7'),
            C('Hearts', 'Ace'), C('Clubs', '2'), C('Diamonds', 'King') // Ace kicker
        ];
        const result = evaluateHand(fourKindHand);
        assertEquals(result.handName, 'Four of a Kind', "Should be Four of a Kind");
        assertEquals(result.rankValue, 8, "Four of a Kind rankValue should be 8");
        assertEquals(result.bestCards[4].rank, 'Ace', "Four of a Kind kicker should be Ace");
    },

    // Full House
    testIsFullHouse_Positive: () => {
        const fhHand = [
            C('Hearts', 'King'), C('Diamonds', 'King'), C('Clubs', 'King'),
            C('Spades', '5'), C('Hearts', '5'),
            C('Clubs', '2'), C('Diamonds', 'Jack')
        ];
        const result = evaluateHand(fhHand);
        assertEquals(result.handName, 'Full House', "Should be Full House (Kings over 5s)");
        assertEquals(result.rankValue, 7, "Full House rankValue should be 7");
    },
    testIsFullHouse_FromTwoTrips: () => { // e.g. KKK QQ + Q on board
        const hand = [C('Hearts', 'King'), C('Diamonds', 'King')]; // KK
        const community = [C('Clubs', 'King'), C('Spades', 'Queen'), C('Hearts', 'Queen'), C('Diamonds', 'Queen'), C('Clubs', '2')]; // K QQQ 2
        const result = evaluateHand([...hand, ...community]); // KKKQQQ2 -> should be Queens full of Kings (QQQKK)
        assertEquals(result.handName, 'Full House', "Should be Full House (Queens full of Kings)");
        assertEquals(result.bestCards[0].rank, 'Queen', "Full House three-of-a-kind part should be Queens");
    },


    // Flush
    testIsFlush_Positive: () => {
        const flushHand = [
            C('Diamonds', 'Ace'), C('Diamonds', '7'), C('Diamonds', '5'), C('Diamonds', '3'), C('Diamonds', '2'),
            C('Clubs', 'King'), C('Hearts', 'Queen')
        ];
        const result = evaluateHand(flushHand);
        assertEquals(result.handName, 'Flush', "Should be Flush (Diamonds)");
        assertEquals(result.rankValue, 6, "Flush rankValue should be 6");
        assertEquals(result.bestCards.map(c=>c.rank).join(','), "Ace,7,5,3,2", "Flush cards should be A,7,5,3,2");
    },
    testIsFlush_Negative_FourSameSuit: () => {
        const notFlushHand = [
            C('Diamonds', 'Ace'), C('Diamonds', '7'), C('Diamonds', '5'), C('Diamonds', '3'), C('Spades', '2'), // Only 4 Diamonds
            C('Clubs', 'King'), C('Hearts', 'Queen')
        ];
        const result = evaluateHand(notFlushHand);
        assert(result.handName !== 'Flush', "Should not be Flush (only 4 Diamonds)");
    },

    // Straight
    testIsStraight_Positive_AceHigh: () => {
        const straightHand = [
            C('Hearts', 'Ace'), C('Diamonds', 'King'), C('Clubs', 'Queen'), C('Spades', 'Jack'), C('Hearts', '10'),
            C('Clubs', '2'), C('Diamonds', '3')
        ];
        const result = evaluateHand(straightHand);
        assertEquals(result.handName, 'Straight', "Should be Straight (Ace-high)");
        assertEquals(result.rankValue, 5, "Straight rankValue should be 5");
    },
    testIsStraight_Positive_AceLow: () => {
        const straightAceLowHand = [
            C('Hearts', 'Ace'), C('Diamonds', '2'), C('Clubs', '3'), C('Spades', '4'), C('Hearts', '5'),
            C('Clubs', 'King'), C('Diamonds', 'Queen')
        ];
        const result = evaluateHand(straightAceLowHand);
        assertEquals(result.handName, 'Straight', "Should be Straight (Ace-low)");
        assertEquals(result.bestCards[0].rank, '5', "Ace-low Straight highest card for comparison is 5");
        assertEquals(result.bestCards[4].rank, 'Ace', "Ace-low Straight should include Ace");
    },
    testIsStraight_Positive_SixHigh: () => {
        const straightHand = [
            C('Hearts', '6'), C('Diamonds', '5'), C('Clubs', '4'), C('Spades', '3'), C('Hearts', '2'),
            C('Clubs', 'King'), C('Diamonds', 'Queen')
        ];
        const result = evaluateHand(straightHand);
        assertEquals(result.handName, 'Straight', "Should be Straight (6-high)");
    },
    testIsStraight_Negative_Gap: () => {
        const notStraightHand = [ // A, K, Q, J, 9 (missing 10)
            C('Hearts', 'Ace'), C('Diamonds', 'King'), C('Clubs', 'Queen'), C('Spades', 'Jack'), C('Hearts', '9'),
            C('Clubs', '2'), C('Diamonds', '3')
        ];
        const result = evaluateHand(notStraightHand);
        assert(result.handName !== 'Straight', "Should not be Straight (A,K,Q,J,9)");
    },
     testIsStraight_WithPairInside: () => { // e.g. 7 8 8 9 T J Q -> should be J high straight
        const hand = [C('Hearts', 'Jack'), C('Hearts', '10'), C('Hearts', '9'), C('Diamonds', '8'), C('Clubs', '8'), C('Spades', '7'), C('Hearts','Queen')];
        const result = evaluateHand(hand);
        assertEquals(result.handName, 'Straight', "Should be Straight (J-high with pair inside)");
        assertEquals(result.bestCards[0].rank, 'Queen', "Straight J-high best card is Queen");
    },


    // Three of a Kind
    testIsThreeOfAKind_Positive: () => {
        const threeKindHand = [
            C('Hearts', 'Jack'), C('Diamonds', 'Jack'), C('Clubs', 'Jack'),
            C('Spades', '5'), C('Hearts', 'Ace'), C('Clubs', '2'), C('Diamonds', 'King') // Ace, King kickers
        ];
        const result = evaluateHand(threeKindHand);
        assertEquals(result.handName, 'Three of a Kind', "Should be Three of a Kind (Jacks)");
        assertEquals(result.rankValue, 4, "Three of a Kind rankValue should be 4");
        assertEquals(result.bestCards.map(c=>c.rank).slice(3).join(','), "Ace,King", "Kickers should be Ace, King");
    },

    // Two Pair
    testIsTwoPair_Positive: () => {
        const twoPairHand = [
            C('Hearts', 'Queen'), C('Diamonds', 'Queen'), C('Clubs', '8'), C('Spades', '8'),
            C('Hearts', 'Ace'), C('Clubs', '2'), C('Diamonds', '3') // Ace kicker
        ];
        const result = evaluateHand(twoPairHand);
        assertEquals(result.handName, 'Two Pair', "Should be Two Pair (Queens and Eights)");
        assertEquals(result.rankValue, 3, "Two Pair rankValue should be 3");
        assertEquals(result.bestCards[4].rank, 'Ace', "Kicker should be Ace");
    },
    testIsTwoPair_FromThreePairs: () => { // QQ, 88, AA -> should be Aces and Queens
        const hand = [C('Hearts', 'Queen'), C('Diamonds', 'Queen'), C('Clubs', '8'), C('Spades', '8'), C('Hearts', 'Ace'), C('Diamonds', 'Ace'), C('Clubs', '2')];
        const result = evaluateHand(hand);
        assertEquals(result.handName, 'Two Pair', "Should be Two Pair (Aces and Queens)");
        assertEquals(result.bestCards[0].rank, 'Ace', "High pair should be Aces");
        assertEquals(result.bestCards[2].rank, 'Queen', "Low pair should be Queens");
        assertEquals(result.bestCards[4].rank, '8', "Kicker should be 8 from remaining pair");
    },

    // One Pair
    testIsOnePair_Positive: () => {
        const onePairHand = [
            C('Hearts', '9'), C('Diamonds', '9'),
            C('Clubs', 'Ace'), C('Spades', 'King'), C('Hearts', 'Queen'), // A, K, Q kickers
            C('Clubs', '2'), C('Diamonds', '5')
        ];
        const result = evaluateHand(onePairHand);
        assertEquals(result.handName, 'One Pair', "Should be One Pair (Nines)");
        assertEquals(result.rankValue, 2, "One Pair rankValue should be 2");
        assertEquals(result.bestCards.map(c=>c.rank).slice(2).join(','), "Ace,King,Queen", "Kickers should be A,K,Q");
    },

    // High Card
    testHighCard_Positive: () => {
        const highCardHand = [
            C('Hearts', 'Ace'), C('Diamonds', 'Jack'), C('Clubs', '9'), C('Spades', '5'), C('Hearts', '3'),
            C('Clubs', '2'), C('Diamonds', '7') // A, J, 9, 7, 5
        ];
        const result = evaluateHand(highCardHand);
        assertEquals(result.handName, 'High Card', "Should be High Card");
        assertEquals(result.rankValue, 1, "High Card rankValue should be 1");
        assertEquals(result.bestCards.map(c=>c.rank).join(','), "Ace,Jack,9,7,5", "Best cards A,J,9,7,5");
    },

    // --- Test evaluateHand comprehensively ---
    testEvaluateHand_PicksBestHand_FourOfAKindOverFullHouse: () => {
        const hand = [ // Has 7777 and also 777AA for a full house
            C('Hearts', '7'), C('Diamonds', '7'), C('Clubs', '7'), C('Spades', '7'),
            C('Hearts', 'Ace'), C('Diamonds', 'Ace'), C('Clubs', 'King')
        ];
        const result = evaluateHand(hand);
        assertEquals(result.handName, 'Four of a Kind', "Should pick Four of a Kind over potential Full House");
    },

    testEvaluateHand_PicksBestHand_FlushOverStraight: () => {
        const hand = [ // Ace-high flush and Ace-high straight possible
            C('Hearts', 'Ace'), C('Hearts', 'King'), C('Hearts', 'Queen'), C('Hearts', 'Jack'), C('Hearts', '10'), // Royal Flush actually
            C('Diamonds', '2'), C('Clubs', '3')
        ];
        const result = evaluateHand(hand);
        // This is actually a Royal Flush, which is a type of Straight Flush, which is higher than Flush
        assertEquals(result.handName, 'Royal Flush', "Should pick Royal Flush (higher than just Flush or Straight)");

        const flushOverStraightHand = [
            C('Hearts', 'Ace'), C('Hearts', 'King'), C('Hearts', 'Queen'), C('Hearts', 'Jack'), C('Hearts', '9'), // Ace-high flush (not straight)
            C('Diamonds', '10'), C('Clubs', '2') // No straight with these community cards if player has A K Q J 9 hearts
        ];
        const result2 = evaluateHand(flushOverStraightHand);
        assertEquals(result2.handName, 'Flush', "Should be Flush");
    },

    // --- Test determineWinner ---
    testDetermineWinner_StrongerHandWins: () => {
        const player1 = { id: 'P1', handDetails: evaluateHand([C('H','A'),C('H','K'),C('H','Q'),C('H','J'),C('H','10'), C('D','2'),C('C','3')]) }; // Royal Flush
        const player2 = { id: 'P2', handDetails: evaluateHand([C('S','7'),C('S','7'),C('S','7'),C('S','7'), C('D','A'),C('C','K'),C('H','2')]) }; // Four of a Kind 7s
        const winners = determineWinner([player1, player2]);
        assertEquals(winners.length, 1, "Should be one winner");
        assertEquals(winners[0].id, 'P1', "Player 1 should win with Royal Flush");
    },

    testDetermineWinner_KickerWins_OnePair: () => {
        // P1: Pair of Aces, King kicker
        const p1Hand = [C('H','A'), C('S','A'), C('D','K'), C('C','Q'), C('H','2'), C('S','4'), C('D','5')];
        // P2: Pair of Aces, Queen kicker (actually, player 2 has Q,J,9 kicker here, P1 has K,Q,5)
        const p2Hand = [C('C','A'), C('D','A'), C('H','Q'), C('S','J'), C('D','9'), C('H','3'), C('C','6')];

        const player1 = { id: 'P1', handDetails: evaluateHand(p1Hand) };
        const player2 = { id: 'P2', handDetails: evaluateHand(p2Hand) };
        // P1 best 5: A A K Q 5
        // P2 best 5: A A Q J 9
        const winners = determineWinner([player1, player2]);
        assertEquals(winners.length, 1, "Should be one winner by kicker");
        assertEquals(winners[0].id, 'P1', "Player 1 should win with King kicker");
    },
     testDetermineWinner_KickerWins_Flush: () => {
        // P1: Flush A K Q J 9 Hearts
        const p1Hand = [C('H','A'), C('H','K'), C('H','Q'), C('H','J'), C('H','9'), C('S','2'), C('D','3')];
        // P2: Flush A K Q J 8 Hearts
        const p2Hand = [C('H','A'), C('H','K'), C('H','Q'), C('H','J'), C('H','8'), C('S','4'), C('D','5')];
        const player1 = { id: 'P1', handDetails: evaluateHand(p1Hand) };
        const player2 = { id: 'P2', handDetails: evaluateHand(p2Hand) };
        const winners = determineWinner([player1, player2]);
        assertEquals(winners.length, 1, "Flush Kicker: Should be one winner");
        assertEquals(winners[0].id, 'P1', "Flush Kicker: Player 1 should win (9 vs 8)");
    },

    testDetermineWinner_SplitPot_IdenticalHands: () => {
        // Both players effectively have the same straight using community cards
        const community = [C('C','10'), C('D','9'), C('H','8'), C('S','7'), C('C','6')]; // Board makes a 10-high straight
        const p1Cards = [C('H','A'), C('H','2')]; // P1 uses board
        const p2Cards = [C('S','K'), C('S','Q')]; // P2 uses board
        const player1 = { id: 'P1', handDetails: evaluateHand([...p1Cards, ...community]) };
        const player2 = { id: 'P2', handDetails: evaluateHand([...p2Cards, ...community]) };

        assertEquals(player1.handDetails.handName, 'Straight', "P1 should have a straight");
        assertEquals(player2.handDetails.handName, 'Straight', "P2 should have a straight");
        assertEquals(player1.handDetails.bestCards[0].value, player2.handDetails.bestCards[0].value, "Both straights should be same high card");

        const winners = determineWinner([player1, player2]);
        assertEquals(winners.length, 2, "Should be a split pot, 2 winners");
    },
    testDetermineWinner_SplitPot_TwoIdenticalFullHouses: () => {
        const p1Hand = [C('H','K'), C('D','K'), C('C','K'), C('S','Q'), C('H','Q'), C('D','2'), C('C','3')]; // KKK QQ
        const p2Hand = [C('S','K'), C('C','K'), C('H','K'), C('D','Q'), C('S','Q'), C('H','4'), C('C','5')]; // KKK QQ
        const player1 = { id: 'P1', handDetails: evaluateHand(p1Hand) };
        const player2 = { id: 'P2', handDetails: evaluateHand(p2Hand) };
        const winners = determineWinner([player1, player2]);
        assertEquals(winners.length, 2, "Split Pot Full House: Should be 2 winners");
    },
};

// --- Run Tests ---
// This should be called after the main script and this test script are loaded.
// In test_runner.html, this is typically done via DOMContentLoaded or similar.
document.addEventListener('DOMContentLoaded', () => {
    if (typeof runTests === 'function' && typeof PokerTests === 'object') {
        runTests(PokerTests); // runTests is defined in test_runner.html
    } else {
        console.error("Test runner or PokerTests not found. Ensure test_runner.html is set up correctly.");
        const resultsContainer = document.getElementById('testResults');
        if(resultsContainer) resultsContainer.innerHTML = '<p style="color:red;">Error: Test runner or PokerTests not found.</p>';
    }
});
