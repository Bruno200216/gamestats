import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BackButton from './BackButton'

import { API } from '../config'

export default function NewPochaWizard() {
  const navigate = useNavigate()
  const [players, setPlayers] = useState([])
  const [numPlayers, setNumPlayers] = useState(4)
  const [selectedPlayers, setSelectedPlayers] = useState([])
  const [newPlayerName, setNewPlayerName] = useState('')
  const [nameError, setNameError] = useState('')

  useEffect(() => {
    loadPlayers()
  }, [])

  const loadPlayers = async () => {
    const p = await fetch(`${API}/players`).then(r => r.json())
    setPlayers(p || [])
  }

  useEffect(() => {
    if (selectedPlayers.length > numPlayers) {
      setSelectedPlayers(selectedPlayers.slice(0, numPlayers))
    }
  }, [numPlayers])

  const createPlayer = async (e) => {
    e.preventDefault()
    setNameError('')
    
    const trimmedName = newPlayerName.trim()
    if (!trimmedName) return

    // Check if player name already exists
    const exists = players.find(p => p.name.toLowerCase() === trimmedName.toLowerCase())
    if (exists) {
      setNameError(`Player "${trimmedName}" already exists`)
      return
    }

    const res = await fetch(`${API}/players`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: trimmedName })
    })

    if (res.ok) {
      const newPlayer = await res.json()
      setPlayers([...players, newPlayer])
      setSelectedPlayers([...selectedPlayers, newPlayer.id])
      setNewPlayerName('')
    } else {
      const error = await res.json()
      setNameError(error.error || 'Failed to create player')
    }
  }

  const togglePlayer = (playerId) => {
    const isSelected = selectedPlayers.includes(playerId)
    if (isSelected) {
      setSelectedPlayers(selectedPlayers.filter(id => id !== playerId))
    } else {
      if (selectedPlayers.length < numPlayers) {
        setSelectedPlayers([...selectedPlayers, playerId])
      }
    }
  }

  const canSubmit = selectedPlayers.length === numPlayers && numPlayers >= 4 && numPlayers <= 6

  const createGame = async () => {
    if (!canSubmit) return
    
    // Create game with empty matrices (will be filled in live screen)
    const payload = {
      player_ids: selectedPlayers.map(id => Number(id)),
      points: [], // Start empty - will be initialized in PochaLive
      predictions: [],
      tricks: [],
      final_position: []
    }
    
    const res = await fetch(`${API}/games`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    
    if (res.ok) {
      const data = await res.json()
      const gameId = data.id
      // Navigate to live game input screen
      navigate(`/games/${gameId}/live`)
    } else {
      const data = await res.json().catch(() => ({}))
      alert(data.error || 'Error creating game')
    }
  }

  const getPlayerName = (id) => players.find(p => p.id === id)?.name || `Player #${id}`

  return (
    <div className="min-h-screen bg-bg-base">
      <div className="max-w-4xl mx-auto p-6">
        <BackButton />
        
        <div className="mb-6">
          <h1 className="text-text-primary text-3xl font-bold mb-2">New Pocha Game</h1>
          <p className="text-text-secondary">Select {numPlayers} players to start the game</p>
        </div>

        {/* Number of Players */}
        <div className="bg-surface-elevated rounded-lg p-5 mb-4 border border-border-subtle shadow-sm">
          <label className="block mb-3">
            <span className="text-text-primary font-medium">Number of Players</span>
            <select
              value={numPlayers}
              onChange={e => setNumPlayers(Number(e.target.value))}
              className="mt-2 w-full bg-surface rounded-lg px-4 h-10 text-text-primary border border-border-subtle focus:border-border-focus outline-none"
            >
              <option value={4}>4 Players</option>
              <option value={5}>5 Players</option>
              <option value={6}>6 Players</option>
            </select>
          </label>
        </div>

        {/* Create New Player */}
        <div className="bg-surface-elevated rounded-lg p-5 mb-4 border border-border-subtle shadow-sm">
          <h2 className="text-text-primary font-semibold mb-3">Create New Player</h2>
          <form onSubmit={createPlayer} className="flex gap-2">
            <input
              value={newPlayerName}
              onChange={e => { setNewPlayerName(e.target.value); setNameError('') }}
              placeholder="Player name"
              className="flex-1 bg-surface rounded-lg px-4 h-10 text-text-primary border border-border-subtle focus:border-border-focus outline-none"
            />
            <button
              type="submit"
              className="bg-brand text-white rounded-lg px-5 h-10 font-medium hover:bg-brand-600 shadow-sm"
            >
              + Add New
            </button>
          </form>
          {nameError && <p className="text-negative text-sm mt-2">{nameError}</p>}
        </div>

        {/* Select Existing Players */}
        <div className="bg-surface-elevated rounded-lg p-5 mb-4 border border-border-subtle shadow-sm">
          <h2 className="text-text-primary font-semibold mb-3">
            Select Players ({selectedPlayers.length}/{numPlayers})
          </h2>
          
          {/* Selected Players Preview */}
          {selectedPlayers.length > 0 && (
            <div className="mb-4 p-3 bg-surface rounded-lg border border-border-subtle">
              <p className="text-text-muted text-sm mb-2">Selected:</p>
              <div className="flex flex-wrap gap-2">
                {selectedPlayers.map((id, idx) => (
                  <span key={id} className="bg-brand bg-opacity-20 text-brand rounded-pill px-3 py-1 text-sm font-medium">
                    {idx + 1}. {getPlayerName(id)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Player Selection Grid */}
          <div className="grid grid-cols-2 gap-2 max-h-96 overflow-y-auto">
            {players.map(p => {
              const isSelected = selectedPlayers.includes(p.id)
              const canSelect = selectedPlayers.length < numPlayers || isSelected
              
              return (
                <label
                  key={p.id}
                  className={`flex items-center gap-2 p-3 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-brand bg-opacity-10 border-brand'
                      : canSelect
                      ? 'bg-surface border-border-subtle hover:border-border-strong'
                      : 'bg-surface border-border-subtle opacity-50 cursor-not-allowed'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => togglePlayer(p.id)}
                    disabled={!canSelect}
                    className="w-4 h-4"
                  />
                  <div className="flex-1">
                    <span className="text-text-primary font-medium">{p.name}</span>
                    <div className="text-text-muted text-xs mt-0.5">
                      {p.total_games} games · {p.win_rate_pct?.toFixed(1)}% WR
                    </div>
                  </div>
                </label>
              )
            })}
            {players.length === 0 && (
              <p className="col-span-2 text-text-secondary text-center py-8">
                No players available. Create one above!
              </p>
            )}
          </div>
        </div>

        {/* Create Game Button */}
        <div className="flex justify-end gap-3">
          <button
            onClick={() => navigate('/')}
            className="rounded-lg px-5 h-12 border border-border-subtle text-text-primary hover:border-border-strong"
          >
            Cancel
          </button>
          <button
            onClick={createGame}
            disabled={!canSubmit}
            className={`rounded-lg px-6 h-12 font-medium shadow-md ${
              canSubmit
                ? 'bg-brand text-white hover:bg-brand-600'
                : 'bg-surface border border-border-subtle text-text-muted cursor-not-allowed'
            }`}
          >
            Start Game →
          </button>
        </div>
      </div>
    </div>
  )
}