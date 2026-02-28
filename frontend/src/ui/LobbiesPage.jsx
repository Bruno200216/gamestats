import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BackButton from './BackButton'

import { API } from '../config'

export default function LobbiesPage({ embedded = false }) {
  const [lobbies, setLobbies] = useState([])
  const [players, setPlayers] = useState([])
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [showAddPlayers, setShowAddPlayers] = useState(null)
  const [lobbyName, setLobbyName] = useState('')
  const [selectedPlayers, setSelectedPlayers] = useState([])
  const [newPlayerName, setNewPlayerName] = useState('')
  const [nameError, setNameError] = useState('')

  const load = async () => {
    const query = search ? `?search=${encodeURIComponent(search)}` : ''
    const l = await fetch(`${API}/lobbies${query}`).then(r => r.json())
    setLobbies(l || [])
  }

  const loadPlayers = async () => {
    const p = await fetch(`${API}/players`).then(r => r.json())
    setPlayers(p || [])
  }

  useEffect(() => { load() }, [search])
  useEffect(() => { loadPlayers() }, [])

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

  const createLobby = async (e) => {
    e.preventDefault()
    const body = JSON.stringify({ name: lobbyName, player_ids: selectedPlayers })
    await fetch(`${API}/lobbies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    })
    setLobbyName('')
    setSelectedPlayers([])
    setShowCreate(false)
    load()
  }

  const addPlayersToLobby = async (e) => {
    e.preventDefault()
    if (!showAddPlayers) return
    const body = JSON.stringify({ player_ids: selectedPlayers })
    await fetch(`${API}/lobbies/${showAddPlayers.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body
    })
    setSelectedPlayers([])
    setShowAddPlayers(null)
    load()
  }

  const deleteLobby = async (lobby) => {
    if (!confirm(`Delete lobby "${lobby.name}"?`)) return
    await fetch(`${API}/lobbies/${lobby.id}`, { method: 'DELETE' })
    load()
  }

  const togglePlayer = (playerId) => {
    setSelectedPlayers(prev =>
      prev.includes(playerId)
        ? prev.filter(id => id !== playerId)
        : [...prev, playerId]
    )
  }

  const getPlayerName = (id) => players.find(p => p.id === id)?.name || `Player #${id}`

  const content = (
    <>
      {!embedded && <h1 className="text-text-primary text-2xl mb-4">Lobbies</h1>}

      {/* Search and Actions */}
      <div className="flex gap-2 mb-4">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search lobbies..."
          className="flex-1 bg-surface-elevated rounded-lg px-4 h-10 text-text-primary border border-border-subtle focus:border-border-focus outline-none"
        />
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="bg-brand text-white rounded-lg px-5 h-10 font-medium hover:bg-brand-600 shadow-sm"
        >
          {showCreate ? 'Cancel' : '+ Create Lobby'}
        </button>
      </div>

      {/* Create Lobby Form */}
      {showCreate && (
        <form onSubmit={createLobby} className="bg-surface-elevated rounded-lg p-5 mb-4 border border-border-subtle shadow-md">
          <h2 className="text-text-primary text-lg font-semibold mb-4">New Lobby</h2>
          <input
            value={lobbyName}
            onChange={e => setLobbyName(e.target.value)}
            placeholder="Lobby name"
            className="w-full bg-surface rounded-lg px-4 h-10 text-text-primary mb-4 border border-border-subtle focus:border-border-focus outline-none"
            required
          />
          
          {/* Create New Player */}
          <div className="mb-4 p-4 bg-surface rounded-lg border border-border-subtle">
            <h3 className="text-text-secondary text-sm font-medium mb-2">Create New Player</h3>
            <form onSubmit={createPlayer} className="flex gap-2">
              <input
                value={newPlayerName}
                onChange={e => { setNewPlayerName(e.target.value); setNameError('') }}
                placeholder="Player name"
                className="flex-1 bg-surface-elevated rounded-lg px-3 h-9 text-text-primary border border-border-subtle focus:border-border-focus outline-none"
              />
              <button type="submit" className="bg-brand text-white rounded-lg px-4 h-9 text-sm font-medium hover:bg-brand-600">
                + Add New
              </button>
            </form>
            {nameError && <p className="text-negative text-sm mt-2">{nameError}</p>}
          </div>

          {/* Select Existing Players */}
          <div className="mb-4">
            <h3 className="text-text-secondary text-sm font-medium mb-2">Select Existing Players</h3>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
              {players.map(p => (
                <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPlayers.includes(p.id)}
                    onChange={() => togglePlayer(p.id)}
                    className="w-4 h-4"
                  />
                  <span className="text-text-primary">{p.name}</span>
                </label>
              ))}
              {players.length === 0 && (
                <span className="text-text-secondary text-sm col-span-2">No players yet</span>
              )}
            </div>
          </div>
          
          <button type="submit" className="bg-brand text-white rounded-lg px-5 h-10 font-medium hover:bg-brand-600 shadow-sm">
            Create Lobby
          </button>
        </form>
      )}

      {/* Add Players to Lobby Modal */}
      {showAddPlayers && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
          <form onSubmit={addPlayersToLobby} className="bg-surface-elevated rounded-lg p-6 max-w-md w-full mx-4 border border-border-subtle shadow-lg">
            <h2 className="text-text-primary text-lg font-semibold mb-4">Add Players to {showAddPlayers.name}</h2>
            <div className="mb-4">
              <h3 className="text-text-secondary text-sm mb-2">Current Players:</h3>
              <div className="flex flex-wrap gap-2 mb-3">
                {(showAddPlayers.player_ids || []).map(id => (
                  <span key={id} className="bg-surface rounded px-2 py-1 text-text-primary text-sm">
                    {getPlayerName(id)}
                  </span>
                ))}
                {(!showAddPlayers.player_ids || showAddPlayers.player_ids.length === 0) && (
                  <span className="text-text-secondary text-sm">No players yet</span>
                )}
              </div>
              <h3 className="text-text-secondary text-sm mb-2">Select New Players:</h3>
              <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                {players.map(p => (
                  <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedPlayers.includes(p.id)}
                      onChange={() => togglePlayer(p.id)}
                      className="w-4 h-4"
                    />
                    <span className="text-text-primary">{p.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-brand text-white rounded-lg px-4 h-10 font-medium hover:bg-brand-600 shadow-sm">
                Add Selected
              </button>
              <button
                type="button"
                onClick={() => { setShowAddPlayers(null); setSelectedPlayers([]) }}
                className="rounded-lg px-4 h-10 border border-border-subtle text-text-primary hover:border-border-strong"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lobbies List */}
      <ul className="space-y-3">
        {lobbies.map(lobby => (
          <li key={lobby.id} className="bg-surface rounded-lg border border-border-subtle hover:border-border-strong transition-all shadow-sm">
            <Link to={`/lobbies/${lobby.id}`} className="block p-4 pb-3">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <h3 className="text-text-primary text-lg font-semibold hover:text-brand transition-colors">{lobby.name}</h3>
                  <p className="text-text-muted text-sm mt-1">
                    Created: {new Date(lobby.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </Link>
            <div className="px-4 pb-3">
              <div className="flex flex-wrap gap-2 mb-3">
              {(lobby.player_ids || []).map(id => (
                <span key={id} className="bg-surface-elevated rounded px-2 py-1 text-text-primary text-sm">
                  {getPlayerName(id)}
                </span>
              ))}
                {(!lobby.player_ids || lobby.player_ids.length === 0) && (
                  <span className="text-text-secondary text-sm">No players in this lobby</span>
                )}
              </div>
              <div className="flex items-center gap-2 pt-3 border-t border-border-subtle">
                <button
                  onClick={() => { setShowAddPlayers(lobby); setSelectedPlayers([]) }}
                  className="rounded-lg px-4 h-9 border border-border-subtle text-text-primary hover:border-border-strong"
                >
                  + Add Players
                </button>
                <button
                  onClick={() => deleteLobby(lobby)}
                  className="rounded-lg px-4 h-9 bg-negative text-white hover:opacity-90 shadow-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          </li>
        ))}
        {lobbies.length === 0 && (
          <li className="text-text-secondary text-center py-12 bg-surface rounded-lg border border-border-subtle">
            {search ? 'No lobbies found' : 'No lobbies yet. Click "+ Create Lobby" to start!'}
          </li>
        )}
      </ul>
    </>
  )

  if (embedded) {
    return content
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <BackButton label="Back" />
      {content}
    </div>
  )
}