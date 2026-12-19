'use strict';

// Configuration and session state
const VERSION = 1,
  KEY = 'blackjack-lab-h17-v1',
  RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'],
  SUITS = ['♠', '♥', '♣', '♦'],
  ACTIONS = {
    H: 'Hit',
    S: 'Stand',
    D: 'Double',
    P: 'Split',
    R: 'Surrender',
    I: 'Take insurance',
    N: 'Decline insurance',
  },
  DECKS = [1, 2, 3, 4, 5, 6, 7, 8],
  MAX = 100000000000;
const DEFAULT_RULES = Object.freeze({
  soft17: 'H17',
  payout: '3:2',
  das: true,
  surrender: true,
  double: 'any',
  maxHands: 4,
  insurance: true,
  peekRule: 'standard',
  penetration: 'auto',
  dealStyle: 'auto',
  dealPace: '600',
  burn: 'hidden',
});
let s,
  storageOK = true,
  loadedFresh = false;
const MISSED_LIMIT = 1000;
let dealAnimation = null,
  dealTimeout = null,
  shuffleAnimation = null,
  shuffleTimeout = null;
const SHUFFLE_MS = 1800;
let clockRound = null,
  clockStage = null,
  clockStarted = Date.now(),
  lastClockSave = Date.now();
let selectedMissed = null,
  missedPage = 0;
const MISSED_PAGE_SIZE = 30;
