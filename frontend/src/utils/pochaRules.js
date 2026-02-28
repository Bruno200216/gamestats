// Utilities for La Pocha game rules

/**
 * Calculate the total number of cards based on number of players
 * @param {number} numPlayers - Number of players (4, 5, or 6)
 * @returns {number} Total cards in deck
 */
export function getTotalCards(numPlayers) {
  if (numPlayers === 6) return 48 // Spanish deck with 8s and 9s
  return 40 // Standard Spanish deck (4-5 players)
}

/**
 * Calculate the round structure for a Pocha game
 * Returns an array of objects describing each round
 * @param {number} numPlayers - Number of players (4, 5, or 6)
 * @returns {Array} Array of round objects with: { roundNum, cards, isMountain, phase }
 */
export function getPochaRounds(numPlayers) {
  // Validate numPlayers
  if (!numPlayers || numPlayers < 4 || numPlayers > 6) {
    return [] // Return empty array for invalid input
  }
  
  const totalCards = getTotalCards(numPlayers)
  const maxCards = Math.floor(totalCards / numPlayers)
  
  const rounds = []
  let roundNum = 1
  
  // Phase 1: Going up (1 card to max)
  for (let cards = 1; cards <= maxCards; cards++) {
    rounds.push({
      roundNum: roundNum++,
      cards,
      isMountain: cards === maxCards, // Montaña cuando alcanza el máximo
      phase: 'ascending'
    })
  }
  
  // Phase 2: Mountain - TODAS las rondas con máximo de cartas son montaña
  for (let i = 1; i < numPlayers; i++) {
    rounds.push({
      roundNum: roundNum++,
      cards: maxCards,
      isMountain: true, // Todas las rondas de montaña tienen el emoji
      phase: 'mountain'
    })
  }
  
  // Phase 3: Going down (max-1 to 1)
  for (let cards = maxCards - 1; cards >= 1; cards--) {
    rounds.push({
      roundNum: roundNum++,
      cards,
      isMountain: false,
      phase: 'descending'
    })
  }
  
  return rounds
}

/**
 * Calculate points for a round based on prediction and actual tricks
 * @param {number} predicted - Number of tricks predicted
 * @param {number} actual - Number of tricks actually won
 * @returns {number} Points scored
 */
export function calculatePoints(predicted, actual) {
  if (predicted === actual) {
    // Special case: 0 predicted and 0 won = 5 points (not 5 + 0)
    if (predicted === 0 && actual === 0) {
      return 5
    }
    // Correct prediction: 5 + 2 per trick
    return 5 + (2 * actual)
  } else {
    // Incorrect: -1 per difference
    return -Math.abs(predicted - actual)
  }
}

/**
 * Validate if a prediction is valid for the current round
 * @param {number} cards - Number of cards in the round
 * @param {number} prediction - Predicted tricks
 * @returns {boolean} Whether prediction is valid
 */
export function isValidPrediction(cards, prediction) {
  return prediction >= 0 && prediction <= cards
}

/**
 * Get a description of the current round
 * @param {object} round - Round object from getPochaRounds
 * @returns {string} Human-readable description
 */
export function getRoundDescription(round) {
  if (!round) return ''
  
  if (round.isMountain && round.phase === 'mountain') {
    return `🏔️ Mountain ${round.cards} cards`
  }
  
  if (round.phase === 'ascending') {
    return `⬆️ ${round.cards} card${round.cards > 1 ? 's' : ''}`
  }
  
  if (round.phase === 'descending') {
    return `⬇️ ${round.cards} card${round.cards > 1 ? 's' : ''}`
  }
  
  return `${round.cards} cards`
}

/**
 * Get color/theme for a round phase
 * @param {string} phase - Phase name ('ascending', 'mountain', 'descending')
 * @returns {object} Styling information
 */
export function getPhaseStyle(phase, isMountain = false) {
  // If it's a mountain round, always show mountain emoji
  if (isMountain) {
    return {
      bgColor: 'bg-purple-500',
      textColor: 'text-purple-500',
      borderColor: 'border-purple-500',
      emoji: '🏔️'
    }
  }
  
  switch (phase) {
    case 'ascending':
      return {
        bgColor: 'bg-blue-500',
        textColor: 'text-blue-500',
        borderColor: 'border-blue-500',
        emoji: '⬆️'
      }
    case 'mountain':
      return {
        bgColor: 'bg-purple-500',
        textColor: 'text-purple-500',
        borderColor: 'border-purple-500',
        emoji: '🏔️'
      }
    case 'descending':
      return {
        bgColor: 'bg-orange-500',
        textColor: 'text-orange-500',
        borderColor: 'border-orange-500',
        emoji: '⬇️'
      }
    default:
      return {
        bgColor: 'bg-gray-500',
        textColor: 'text-gray-500',
        borderColor: 'border-gray-500',
        emoji: '🎲'
      }
  }
}

