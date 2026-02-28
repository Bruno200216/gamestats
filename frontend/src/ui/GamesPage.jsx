import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BackButton from './BackButton'

import { API } from '../config'

export default function GamesPage({ embedded = false }) {
  const [games, setGames] = useState([])
  const [lobbies, setLobbies] = useState([])
  const [editingLobby, setEditingLobby] = useState(null) // game id being edited
  const [selectedLobby, setSelectedLobby] = useState('')

  const load = async () => {
    const g = await fetch(`${API}/games`).then(r => r.json())
    setGames(g)
    const l = await fetch(`${API}/lobbies`).then(r => r.json())
    setLobbies(l)
  }
  useEffect(() => { load() }, [])

  const remove = async (game) => {
    if (!confirm(`Delete game #${game.id}?`)) return
    await fetch(`${API}/games/${game.id}`, { method: 'DELETE' })
    load()
  }

  const updateLobby = async (gameId) => {
    const lobbyId = selectedLobby === '' ? null : parseInt(selectedLobby)
    await fetch(`${API}/games/${gameId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lobby_id: lobbyId })
    })
    setEditingLobby(null)
    setSelectedLobby('')
    load()
  }

  const content = (
    <>
      {!embedded && <h1 className="text-text-primary text-2xl mb-4">Games</h1>}
      <ul className="space-y-2">
        {games.map(g => {
          const lobbyName = g.lobby_id ? lobbies.find(l => l.id === g.lobby_id)?.name : null
          const isEditing = editingLobby === g.id
          
          return (
            <li key={g.id} className="bg-surface rounded-lg border border-border-subtle p-4 hover:border-border-strong transition-all shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="flex-1">
                  <span className="text-text-primary font-medium text-lg">Game #{g.id}</span>
                  <div className="flex gap-4 mt-1">
                    <span className="text-text-secondary text-sm">
                      <span className="text-text-muted">Players:</span> {g.num_players}
                    </span>
                    <span className="text-text-secondary text-sm">
                      <span className="text-text-muted">Winner:</span> {g.winner_player_id ? `Player #${g.winner_player_id}` : 'N/A'}
                    </span>
                  </div>
                </div>
                <Link 
                  className="rounded-lg px-4 h-9 flex items-center bg-brand text-white hover:bg-brand-600 shadow-sm" 
                  to={`/games/${g.id}/live`}
                >
                  Edit
                </Link>
                <button 
                  className="rounded-lg px-4 h-9 bg-negative text-white hover:opacity-90 shadow-sm" 
                  onClick={() => remove(g)}
                >
                  Delete
                </button>
              </div>
              
              {/* Lobby assignment section */}
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border-subtle">
                <span className="text-text-muted text-sm">Lobby:</span>
                {isEditing ? (
                  <>
                    <select 
                      value={selectedLobby}
                      onChange={(e) => setSelectedLobby(e.target.value)}
                      className="flex-1 bg-surface rounded px-2 h-8 text-sm text-text-primary border border-border-subtle"
                    >
                      <option value="">None</option>
                      {lobbies.map(l => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                    </select>
                    <button 
                      onClick={() => updateLobby(g.id)}
                      className="rounded px-3 h-8 text-sm bg-green-600 text-white hover:bg-green-700"
                    >
                      Save
                    </button>
                    <button 
                      onClick={() => { setEditingLobby(null); setSelectedLobby('') }}
                      className="rounded px-3 h-8 text-sm border border-border-subtle text-text-secondary hover:text-text-primary"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-text-secondary text-sm">
                      {lobbyName || 'None'}
                    </span>
                    <button 
                      onClick={() => { setEditingLobby(g.id); setSelectedLobby(g.lobby_id?.toString() || '') }}
                      className="rounded px-3 h-8 text-sm border border-border-subtle text-text-primary hover:border-border-strong"
                    >
                      Assign
                    </button>
                  </>
                )}
              </div>
            </li>
          )
        })}
        {games.length === 0 && (
          <li className="text-text-secondary text-center py-12 bg-surface rounded-lg border border-border-subtle">
            No games yet. Click "+ New Game" to start!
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
      <BackButton />
      {content}
    </div>
  )
}


