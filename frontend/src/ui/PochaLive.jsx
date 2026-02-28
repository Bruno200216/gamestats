import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import BackButton from './BackButton'
import { getPochaRounds, calculatePoints, getRoundDescription, getPhaseStyle } from '../utils/pochaRules'

import { API } from '../config'

export default function PochaLive() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [game, setGame] = useState(null)
  const [playerIds, setPlayerIds] = useState([])
  const [playersMap, setPlayersMap] = useState({})
  const [saving, setSaving] = useState(false)
  const [autoSave, setAutoSave] = useState(true)
  const [currentRoundIndex, setCurrentRoundIndex] = useState(0)
  
  // Round data: { predictions: [], tricks: [], points: [] }
  const [roundsData, setRoundsData] = useState([])
  const saveTimeoutRef = useRef(null)
  const saveRef = useRef(null)

  const load = async () => {
    const g = await fetch(`${API}/games/${id}`).then(r => r.json())
    setGame(g)
    const pids = g.player_ids || g.PlayerIDs || []
    setPlayerIds(pids)
    
    // Load existing data
    const existingPoints = g.points || []
    const existingPredictions = g.predictions || []
    const existingTricks = g.tricks || []
    const numPlayers = g.num_players || pids.length
    const pochaRounds = getPochaRounds(numPlayers)
    
    // Initialize rounds data from backend or create empty
    const rData = pochaRounds.map((round, idx) => {
      // When loading from DB, preserve the values (including 0)
      // When no data exists, use null for empty fields
      const predictions = idx < existingPredictions.length 
        ? [...existingPredictions[idx].slice(0, numPlayers), ...Array(6 - numPlayers).fill(null)]
        : Array(6).fill(null)
      
      const tricks = idx < existingTricks.length
        ? [...existingTricks[idx].slice(0, numPlayers), ...Array(6 - numPlayers).fill(null)]
        : Array(6).fill(null)
      
      const points = idx < existingPoints.length
        ? [...existingPoints[idx].slice(0, numPlayers), ...Array(6 - numPlayers).fill(0)]
        : Array(6).fill(0)
      
      return { predictions, tricks, points }
    })
    setRoundsData(rData)
    
    const allPlayers = await fetch(`${API}/players`).then(r => r.json())
    const map = Object.fromEntries(allPlayers.map(p => [p.id, p]))
    setPlayersMap(map)
  }

  useEffect(() => { load() }, [id])

  const updatePrediction = (roundIdx, playerIdx, value) => {
    setRoundsData(prev => {
      const copy = JSON.parse(JSON.stringify(prev))
      // If empty, set to null/undefined; otherwise parse the number
      const numValue = value === '' ? null : parseInt(value, 10)
      copy[roundIdx].predictions[playerIdx] = numValue
      // Recalculate points if tricks is also set
      const tricks = copy[roundIdx].tricks[playerIdx]
      if (numValue !== null && tricks !== null && tricks !== undefined) {
        copy[roundIdx].points[playerIdx] = calculatePoints(numValue, tricks)
      } else {
        copy[roundIdx].points[playerIdx] = 0
      }
      return copy
    })
  }

  const updateTricks = (roundIdx, playerIdx, value) => {
    setRoundsData(prev => {
      const copy = JSON.parse(JSON.stringify(prev))
      // If empty, set to null/undefined; otherwise parse the number
      const tricks = value === '' ? null : parseInt(value, 10)
      const predictions = copy[roundIdx].predictions[playerIdx]
      copy[roundIdx].tricks[playerIdx] = tricks
      // Auto-calculate points only if both values are set
      if (predictions !== null && predictions !== undefined && tricks !== null && tricks !== undefined) {
        copy[roundIdx].points[playerIdx] = calculatePoints(predictions, tricks)
      } else {
        copy[roundIdx].points[playerIdx] = 0
      }
      return copy
    })
  }

  const save = useCallback(async (shouldRedirect = false) => {
    if (!game || roundsData.length === 0) return
    setSaving(true)
    // Convert rounds data to matrices for backend (convert null to 0)
    const pointsMatrix = roundsData.map(rd => rd.points.map(v => v || 0))
    const predictionsMatrix = roundsData.map(rd => rd.predictions.map(v => v === null || v === undefined ? 0 : v))
    const tricksMatrix = roundsData.map(rd => rd.tricks.map(v => v === null || v === undefined ? 0 : v))
    
    const payload = { 
      points: pointsMatrix,
      predictions: predictionsMatrix,
      tricks: tricksMatrix,
      final_position: [] 
    }
    
    const res = await fetch(`${API}/games/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      alert(data.error || 'Error saving game')
      setSaving(false)
    } else {
      // Solo redirigir si es un save manual
      if (shouldRedirect) {
        navigate('/')
      } else {
        setSaving(false)
      }
    }
  }, [game, roundsData, id, navigate])

  // Keep save ref updated
  useEffect(() => {
    saveRef.current = save
  }, [save])

  // Auto-save effect (MUST be after save declaration)
  useEffect(() => {
    if (!autoSave || !game || roundsData.length === 0 || saving) return
    
    // Clear previous timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    
    // Set new timeout
    saveTimeoutRef.current = setTimeout(() => {
      if (saveRef.current) {
        saveRef.current()
      }
    }, 3000)
    
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundsData, autoSave, game, saving])

  const numPlayers = game?.num_players || playerIds.length || 0
  const pochaRounds = useMemo(() => {
    if (numPlayers < 4 || numPlayers > 6) return []
    return getPochaRounds(numPlayers)
  }, [numPlayers])

  const cumulative = useMemo(() => {
    if (!roundsData || roundsData.length === 0) return []
    const sums = Array(6).fill(0)
    const out = []
    for (let r = 0; r < roundsData.length; r++) {
      const points = roundsData[r].points
      // Check if this round has any data (non-zero points, predictions or tricks)
      const hasData = points.some((p, idx) => 
        p !== 0 || 
        (roundsData[r].predictions[idx] !== null && roundsData[r].predictions[idx] !== undefined) || 
        (roundsData[r].tricks[idx] !== null && roundsData[r].tricks[idx] !== undefined)
      )
      
      if (!hasData) {
        // Skip rounds without data for the chart
        continue
      }
      
      for (let c = 0; c < 6; c++) {
        sums[c] += points[c] || 0
      }
      out.push([...sums])
    }
    return out
  }, [roundsData])

  const fillRandomData = () => {
    if (!window.confirm('¿Rellenar toda la partida con datos aleatorios? Esto sobrescribirá los datos existentes.')) {
      return
    }
    
    const newRoundsData = pochaRounds.map((round) => {
      const predictions = []
      const tricks = []
      const points = []
      
      for (let i = 0; i < numPlayers; i++) {
        // First generate actual tricks won
        const actualTricks = Math.floor(Math.random() * (round.cards + 1))
        
        // Now generate prediction - 60% chance of being correct or close
        let prediction
        const rand = Math.random()
        
        if (rand < 0.4) {
          // 40% chance: exact prediction (acierto)
          prediction = actualTricks
        } else if (rand < 0.7) {
          // 30% chance: off by 1
          const offset = Math.random() < 0.5 ? -1 : 1
          prediction = Math.max(0, Math.min(round.cards, actualTricks + offset))
        } else if (rand < 0.85) {
          // 15% chance: off by 2
          const offset = Math.random() < 0.5 ? -2 : 2
          prediction = Math.max(0, Math.min(round.cards, actualTricks + offset))
        } else {
          // 15% chance: random (mal cálculo)
          prediction = Math.floor(Math.random() * (round.cards + 1))
        }
        
        predictions.push(prediction)
        tricks.push(actualTricks)
        
        // Calculate points based on rules
        points.push(calculatePoints(prediction, actualTricks))
      }
      
      // Fill remaining slots with null (for players 5 and 6 if not playing)
      while (predictions.length < 6) {
        predictions.push(null)
        tricks.push(null)
        points.push(0)
      }
      
      return { predictions, tricks, points }
    })
    
    setRoundsData(newRoundsData)
  }

  if (!game) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <div className="text-text-primary text-lg">Loading game...</div>
      </div>
    )
  }

  const headerNames = playerIds.slice(0, numPlayers).map((pid, idx) => 
    playersMap[pid]?.name || `P${idx + 1}`
  )

  // Calculate total standings (ALL rounds)
  let totalScores = Array(6).fill(0)
  for (const rd of roundsData) {
    for (let i = 0; i < 6; i++) {
      totalScores[i] += rd.points[i] || 0
    }
  }
  
  // Calculate scores up to current round (for "Current" display in data entry)
  const completedRounds = roundsData.slice(0, currentRoundIndex + 1)
  let currentScores = Array(6).fill(0)
  for (const rd of completedRounds) {
    for (let i = 0; i < 6; i++) {
      currentScores[i] += rd.points[i] || 0
    }
  }
  
  const standings = playerIds.slice(0, numPlayers).map((pid, idx) => ({
    id: pid,
    name: headerNames[idx],
    score: totalScores[idx] || 0,
    index: idx
  })).sort((a, b) => b.score - a.score)

  const currentRound = pochaRounds[currentRoundIndex]
  const currentRoundData = roundsData[currentRoundIndex] || { predictions: Array(6).fill(0), tricks: Array(6).fill(0), points: Array(6).fill(0) }

  const phaseStyle = currentRound ? getPhaseStyle(currentRound.phase, currentRound.isMountain) : getPhaseStyle('ascending')

  return (
    <div className="min-h-screen bg-bg-base pb-12">
      <div className="max-w-7xl mx-auto p-6">
        <BackButton />

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-text-primary text-3xl font-bold">
              🎴 Pocha Live <span className="text-brand">· Game #{game.id}</span>
            </h1>
            <p className="text-text-secondary mt-1">
              {numPlayers} players · {pochaRounds.length} total rounds
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-text-secondary text-sm">
              <input
                type="checkbox"
                checked={autoSave}
                onChange={e => setAutoSave(e.target.checked)}
                className="w-4 h-4"
              />
              Auto-save
            </label>
            {saving && <span className="text-text-muted text-sm animate-pulse">💾 Saving...</span>}
            <button
              onClick={fillRandomData}
              className="rounded-lg px-4 h-10 bg-purple-600 text-white hover:bg-purple-700 shadow-sm font-medium flex items-center gap-2"
            >
              <span>🎲</span>
              <span>Fill Random</span>
            </button>
            <button
              onClick={() => save(true)}
              className="rounded-lg px-4 h-10 bg-brand text-white hover:bg-brand-600 shadow-sm font-medium"
            >
              💾 Save
            </button>
          </div>
        </div>

        {/* Round Navigator */}
        <div className="bg-surface-elevated rounded-lg p-5 mb-6 border border-border-subtle shadow-md">
              <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-text-primary text-2xl font-bold flex items-center gap-2">
                {phaseStyle.emoji} Round {currentRound?.roundNum || 1} of {pochaRounds.length}
              </h2>
              <p className={`mt-1 font-medium ${phaseStyle.textColor}`}>
                {getRoundDescription(currentRound)} · {currentRound?.phase === 'mountain' ? 'Mountain Peak!' : `${currentRound?.cards} cards per player`}
              </p>
            </div>
                <div className="flex gap-2">
                  <button
                onClick={() => setCurrentRoundIndex(Math.max(0, currentRoundIndex - 1))}
                disabled={currentRoundIndex === 0}
                className="rounded-lg px-4 h-10 border border-border-subtle text-text-primary hover:border-brand disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                ← Previous
                  </button>
                  <button
                onClick={() => setCurrentRoundIndex(Math.min(pochaRounds.length - 1, currentRoundIndex + 1))}
                disabled={currentRoundIndex >= pochaRounds.length - 1}
                className="rounded-lg px-4 h-10 bg-brand text-white hover:bg-brand-600 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                Next →
                  </button>
                </div>
              </div>

          {/* Progress Bar */}
          <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
            <div
              className={`h-full ${phaseStyle.bgColor} transition-all duration-300`}
              style={{ width: `${((currentRoundIndex + 1) / pochaRounds.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Current Round Input */}
          <div className="lg:col-span-2 space-y-6">
            {/* Current Round Data Entry */}
            <div className="bg-surface-elevated rounded-lg p-5 border border-border-subtle shadow-md">
              <h3 className="text-text-primary text-xl font-semibold mb-4">📝 Round {currentRound?.roundNum} - Data Entry</h3>
              
              <div className="space-y-6">
                {headerNames.map((name, idx) => (
                  <div key={idx} className={`p-4 rounded-lg border-2 ${
                    standings[0]?.index === idx ? 'border-blue-400 bg-blue-500 bg-opacity-10' : 'border-border-subtle bg-surface'
                  }`}>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-text-primary font-bold text-lg">{name}</h4>
                      <div className="text-text-secondary text-sm">
                        Current: <span className="font-bold text-text-primary">{currentScores[idx]} pts</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-3">
                      {/* Prediction */}
                      <div>
                        <label className="block text-text-secondary text-xs font-medium mb-1">
                          🎯 Predicted
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={currentRound?.cards || 0}
                          value={currentRoundData.predictions[idx] !== undefined && currentRoundData.predictions[idx] !== null ? currentRoundData.predictions[idx] : ''}
                          onChange={e => updatePrediction(currentRoundIndex, idx, e.target.value)}
                          onWheel={(e) => e.target.blur()}
                          className="w-full bg-surface rounded-lg px-3 h-11 text-text-primary text-center text-lg font-bold border border-border-subtle focus:border-brand outline-none"
                          placeholder="?"
                        />
                      </div>

                      {/* Actual Tricks */}
                      <div>
                        <label className="block text-text-secondary text-xs font-medium mb-1">
                          ✅ Won
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={currentRound?.cards || 0}
                          value={currentRoundData.tricks[idx] !== undefined && currentRoundData.tricks[idx] !== null ? currentRoundData.tricks[idx] : ''}
                          onChange={e => updateTricks(currentRoundIndex, idx, e.target.value)}
                          onWheel={(e) => e.target.blur()}
                          className="w-full bg-surface rounded-lg px-3 h-11 text-text-primary text-center text-lg font-bold border border-border-subtle focus:border-brand outline-none"
                          placeholder="?"
                        />
                      </div>

                      {/* Points */}
                      <div>
                        <label className="block text-text-secondary text-xs font-medium mb-1">
                          💰 Points
                        </label>
                        <div className={`w-full rounded-lg px-3 h-11 flex items-center justify-center text-lg font-bold ${
                          currentRoundData.points[idx] > 0 
                            ? 'bg-green-500 bg-opacity-20 text-green-400 border-2 border-green-500' 
                            : currentRoundData.points[idx] < 0
                            ? 'bg-red-500 bg-opacity-20 text-red-400 border-2 border-red-500'
                            : 'bg-surface border border-border-subtle text-text-muted'
                        }`}>
                          {currentRoundData.points[idx] > 0 ? '+' : ''}{currentRoundData.points[idx] || '—'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* All Rounds Summary */}
            <div className="bg-surface-elevated rounded-lg p-5 border border-border-subtle shadow-md">
              <h3 className="text-text-primary text-xl font-semibold mb-4">📊 All Rounds Summary</h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle">
                      <th className="text-text-secondary font-medium pb-3 pr-3 text-left sticky left-0 bg-surface-elevated">#</th>
                      <th className="text-text-secondary font-medium pb-3 px-2 text-left">Cards</th>
                      {headerNames.map((name, c) => (
                        <th key={c} className="text-text-primary font-semibold pb-3 px-2 text-center">
                          {name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pochaRounds.map((round, r) => {
                      const rd = roundsData[r] || { predictions: Array(6).fill(0), tricks: Array(6).fill(0), points: Array(6).fill(0) }
                      const style = getPhaseStyle(round.phase, round.isMountain)
                      const isCurrent = r === currentRoundIndex
                      
                      // Check if this is the first or last mountain round for border styling
                      const isFirstMountain = round.isMountain && (r === 0 || !pochaRounds[r - 1]?.isMountain)
                      const isLastMountain = round.isMountain && (r === pochaRounds.length - 1 || !pochaRounds[r + 1]?.isMountain)
                      
                      return (
                        <tr 
                          key={r} 
                          className={`border-b border-border-subtle hover:bg-surface cursor-pointer ${
                            isCurrent ? 'bg-blue-500 bg-opacity-10' : ''
                          } ${isFirstMountain ? 'border-t-2 border-t-red-300' : ''} ${isLastMountain ? 'border-b-2 border-b-red-300' : ''}`}
                          onClick={() => {
                            setCurrentRoundIndex(r)
                            // Scroll to top instantly
                            window.scrollTo({ top: 0, behavior: 'instant' })
                          }}
                        >
                          <td className="py-2 pr-3 font-medium sticky left-0 bg-surface-elevated">
                            <span className={isCurrent ? 'text-blue-400 font-bold' : 'text-text-secondary'}>
                              {round.roundNum}
                            </span>
                          </td>
                          <td className="py-2 px-2">
                            <span className={`${style.textColor} text-xs font-medium`}>
                              {style.emoji} {round.cards}
                            </span>
                          </td>
                          {rd.points.slice(0, numPlayers).map((pts, c) => (
                            <td key={c} className="py-2 px-2 text-center">
                              <span className={`font-bold ${
                                pts > 0 ? 'text-green-400' : pts < 0 ? 'text-red-400' : 'text-text-muted'
                              }`}>
                                {pts !== 0 ? (pts > 0 ? '+' : '') + pts : '—'}
                              </span>
                          </td>
                        ))}
                      </tr>
                      )
                    })}
                    {/* Total Row */}
                    <tr className="border-t-2 border-blue-400 bg-surface">
                      <td colSpan="2" className="py-3 pr-3 font-bold text-text-primary">
                        TOTAL
                      </td>
                      {Array.from({ length: numPlayers }).map((_, c) => {
                        const total = roundsData.reduce((sum, rd) => sum + (rd.points[c] || 0), 0)
                        return (
                          <td key={c} className="py-3 px-2 text-center">
                            <span className="font-bold text-lg text-blue-400">
                              {total}
                            </span>
                          </td>
                        )
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column - Standings & Chart */}
          <div className="space-y-4">
            {/* Current Standings */}
            <div className="bg-surface-elevated rounded-lg p-5 border border-border-subtle shadow-md">
              <h2 className="text-text-primary text-xl font-semibold mb-4">🏆 Standings</h2>
              <ul className="space-y-2">
                {standings.map((player, idx) => (
                  <li
                    key={player.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                      idx === 0
                        ? 'bg-blue-500 bg-opacity-10 border-blue-400 shadow-lg'
                        : 'bg-surface border-border-subtle'
                    }`}
                  >
                    <span className={`text-2xl font-bold min-w-8 text-center ${
                      idx === 0 ? 'text-blue-400' : idx === 1 ? 'text-gray-400' : idx === 2 ? 'text-orange-400' : 'text-text-muted'
                    }`}>
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}º`}
                    </span>
                    <div className="flex-1">
                      <div className="text-text-primary font-bold">{player.name}</div>
                      <div className={`text-lg font-bold ${
                        idx === 0 ? 'text-blue-400' : 'text-text-secondary'
                      }`}>
                        {player.score} pts
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Score Chart */}
            <div className="bg-surface-elevated rounded-lg p-5 border border-border-subtle shadow-md">
              <h2 className="text-text-primary text-xl font-semibold mb-4">📈 Score Evolution</h2>
              <LineChart 
                cumulative={cumulative} 
                numPlayers={numPlayers} 
                playerNames={headerNames}
                currentRound={currentRoundIndex}
                pochaRounds={pochaRounds}
                roundsData={roundsData}
              />
            </div>

            {/* Game Rules Quick Reference */}
            <div className="bg-surface-elevated rounded-lg p-5 border border-border-subtle shadow-md">
              <h2 className="text-text-primary font-semibold mb-3">📋 Scoring Rules</h2>
              <div className="space-y-2 text-sm text-text-secondary">
                <div className="p-2 bg-green-500 bg-opacity-10 rounded border border-green-500">
                  <span className="font-bold text-green-400">✅ Correct:</span> 5 + (2 × tricks) points
                </div>
                <div className="p-2 bg-green-500 bg-opacity-10 rounded border border-green-500">
                  <span className="font-bold text-green-400">🎯 Zero trick:</span> 0 pred + 0 won = 5 pts
                </div>
                <div className="p-2 bg-red-500 bg-opacity-10 rounded border border-red-500">
                  <span className="font-bold text-red-400">❌ Wrong:</span> -1 per difference
                </div>
                <div className="mt-3 text-xs">
                  <p className="mb-1"><strong>Examples:</strong></p>
                  <p>• Predicted 0, won 0: <span className="text-green-400 font-bold">+5</span></p>
                  <p>• Predicted 2, won 2: <span className="text-green-400 font-bold">+9</span></p>
                  <p>• Predicted 5, won 5: <span className="text-green-400 font-bold">+15</span></p>
                  <p>• Predicted 2, won 4: <span className="text-red-400 font-bold">-2</span></p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function LineChart({ cumulative, numPlayers, playerNames, currentRound, pochaRounds, roundsData }) {
  const width = 400
  const height = 280
  const padding = 50
  const rounds = cumulative.length

  if (rounds === 0) {
    return (
      <div className="text-text-secondary text-center py-12 bg-surface rounded-lg border border-border-subtle">
        <div className="text-4xl mb-2">📊</div>
        <p>No data yet</p>
        <p className="text-xs mt-1">Start adding round scores!</p>
      </div>
    )
  }

  let maxY = 10
  let minY = 0
  for (const row of cumulative) {
    for (let i = 0; i < numPlayers; i++) {
      const val = row[i] || 0
      if (val > maxY) maxY = val
      if (val < minY) minY = val
    }
  }
  
  // Add padding to y-axis
  maxY = Math.ceil(maxY * 1.1)
  minY = Math.floor(minY * 1.1)
  const yRange = maxY - minY

  const xScale = (i) => padding + (i / Math.max(1, rounds - 1)) * (width - padding * 2)
  const yScale = (v) => height - padding - ((v - minY) / Math.max(1, yRange)) * (height - padding * 2)

  const colors = ['#22c55e', '#3b82f6', '#a78bfa', '#ff6a3d', '#ef4444', '#fbbf24']
  
  // Find mountain boundaries (indices in cumulative array that correspond to first and last mountain rounds)
  const mountainBoundaries = []
  let cumulativeIndex = 0
  for (let r = 0; r < pochaRounds.length; r++) {
    const round = pochaRounds[r]
    const rd = roundsData[r] || { predictions: [], tricks: [], points: [] }
    
    // Check if this round has data (same logic as cumulative calculation)
    const hasData = rd.points.some((p, idx) => 
      p !== 0 || 
      (rd.predictions[idx] !== null && rd.predictions[idx] !== undefined) || 
      (rd.tricks[idx] !== null && rd.tricks[idx] !== undefined)
    )
    
    if (hasData) {
      const isFirstMountain = round.isMountain && (r === 0 || !pochaRounds[r - 1]?.isMountain)
      const isLastMountain = round.isMountain && (r === pochaRounds.length - 1 || !pochaRounds[r + 1]?.isMountain)
      
      if (isFirstMountain) {
        mountainBoundaries.push({ index: cumulativeIndex, type: 'start' })
      }
      if (isLastMountain) {
        mountainBoundaries.push({ index: cumulativeIndex, type: 'end' })
      }
      
      cumulativeIndex++
    }
  }
  
  // Draw grid lines
  const gridLines = []
  const ySteps = 5
  for (let i = 0; i <= ySteps; i++) {
    const val = minY + (yRange * i) / ySteps
    const y = yScale(val)
    gridLines.push(
      <g key={`grid-${i}`}>
        <line
          x1={padding}
          y1={y}
          x2={width - padding}
          y2={y}
          stroke="#2a2f37"
          strokeWidth={1}
          strokeDasharray="2,2"
        />
        <text
          x={padding - 5}
          y={y + 4}
          fontSize={10}
          textAnchor="end"
          fill="#b0b6be"
        >
          {Math.round(val)}
        </text>
      </g>
    )
  }

  const paths = []
  
  for (let p = 0; p < numPlayers; p++) {
    let d = ''
    for (let r = 0; r < rounds; r++) {
      const x = xScale(r)
      const y = yScale(cumulative[r][p] || 0)
      d += (r === 0 ? 'M' : ' L') + x + ' ' + y
    }
    paths.push(
      <path
        key={p}
        d={d}
        fill="none"
        stroke={colors[p % colors.length]}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )
  }

  return (
    <div>
      <svg width={width} height={height} className="bg-surface rounded-lg border border-border-subtle p-2">
        {/* Grid lines */}
        {gridLines}
        
        {/* Axes */}
        <line 
          x1={padding} 
          y1={height - padding} 
          x2={width - padding} 
          y2={height - padding} 
          stroke="#4a5160" 
          strokeWidth={2} 
        />
        <line 
          x1={padding} 
          y1={padding} 
          x2={padding} 
          y2={height - padding} 
          stroke="#4a5160" 
          strokeWidth={2} 
        />

        {/* Mountain boundary markers */}
        {mountainBoundaries.map((boundary, idx) => {
          const x = xScale(boundary.index)
          return (
            <line
              key={`mountain-${idx}`}
              x1={x}
              y1={padding}
              x2={x}
              y2={height - padding}
              stroke="#fca5a5"
              strokeWidth={2}
              strokeDasharray="4,4"
              opacity={0.7}
            />
          )
        })}

        {/* Lines only - no dots for cleaner look */}
        {paths}

        {/* Labels */}
        <text 
          x={width / 2} 
          y={height - 10} 
          fontSize={11} 
          fontWeight="600"
          textAnchor="middle" 
          fill="#b0b6be"
        >
          Round Number
        </text>
        <text 
          x={15} 
          y={height / 2} 
          fontSize={11} 
          fontWeight="600"
          textAnchor="middle" 
          fill="#b0b6be" 
          transform={`rotate(-90 15 ${height / 2})`}
        >
          Total Score
        </text>
      </svg>

      {/* Legend */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {playerNames.map((name, idx) => (
          <div key={idx} className="flex items-center gap-2 text-sm">
            <div
              className="w-4 h-4 rounded-full border-2 border-bg-base"
              style={{ backgroundColor: colors[idx % colors.length] }}
            />
            <span className="text-text-secondary font-medium truncate">{name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}