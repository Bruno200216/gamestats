import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import BackButton from './BackButton'

import { API } from '../config'

export default function LobbyDetailPage() {
  const { id } = useParams()
  const [lobby, setLobby] = useState(null)
  const [games, setGames] = useState([])
  const [players, setPlayers] = useState({})

  const load = async () => {
    // Load lobby info
    const l = await fetch(`${API}/lobbies/${id}`).then(r => r.json())
    setLobby(l)

    // Load all games
    const allGames = await fetch(`${API}/games`).then(r => r.json())
    // Filter games that belong to this lobby
    const lobbyGames = allGames.filter(g => g.lobby_id === parseInt(id))
    setGames(lobbyGames)

    // Load all players for name lookup
    const allPlayers = await fetch(`${API}/players`).then(r => r.json())
    const playersMap = {}
    allPlayers.forEach(p => {
      playersMap[p.id] = p
    })
    setPlayers(playersMap)
  }

  useEffect(() => { load() }, [id])

  const getPlayerName = (playerId) => players[playerId]?.name || `Player #${playerId}`

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getGameName = (game) => {
    const playerNames = (game.player_ids || []).slice(0, 3).map(id => getPlayerName(id))
    if (game.player_ids && game.player_ids.length > 3) {
      return `${playerNames.join(', ')}... (+${game.player_ids.length - 3})`
    }
    return playerNames.join(', ')
  }

  if (!lobby) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <div className="text-text-primary text-lg">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg-base">
      <div className="max-w-5xl mx-auto p-6">
        <BackButton />

        {/* Lobby Header */}
        <div className="bg-surface-elevated rounded-lg p-6 mb-6 border border-border-subtle shadow-md">
          <h1 className="text-text-primary text-3xl font-bold mb-2">{lobby.name}</h1>
          <div className="flex gap-6 text-text-secondary text-sm">
            <span>
              <span className="text-text-muted">Created:</span> {formatDate(lobby.created_at)}
            </span>
            <span>
              <span className="text-text-muted">Games:</span> {games.length}
            </span>
            <span>
              <span className="text-text-muted">Players:</span> {lobby.player_ids?.length || 0}
            </span>
          </div>
          
          {/* Players in lobby */}
          <div className="mt-4 pt-4 border-t border-border-subtle">
            <h3 className="text-text-secondary text-sm font-medium mb-2">Lobby Players:</h3>
            <div className="flex flex-wrap gap-2">
              {(lobby.player_ids || []).map(playerId => (
                <span key={playerId} className="bg-surface rounded px-3 py-1 text-text-primary text-sm border border-border-subtle">
                  {getPlayerName(playerId)}
                </span>
              ))}
              {(!lobby.player_ids || lobby.player_ids.length === 0) && (
                <span className="text-text-muted text-sm">No players in this lobby</span>
              )}
            </div>
          </div>
        </div>

        {/* Games List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-text-primary text-2xl font-bold">Games</h2>
            <Link
              to="/new/pocha"
              className="bg-brand text-white rounded-lg px-5 h-10 flex items-center font-medium hover:bg-brand-600 shadow-sm"
            >
              + New Game
            </Link>
          </div>

          <ul className="space-y-3">
            {games.map(game => {
              const winnerName = game.winner_player_id ? getPlayerName(game.winner_player_id) : 'N/A'
              
              return (
                <li key={game.id} className="bg-surface rounded-lg border border-border-subtle p-4 hover:border-border-strong transition-all shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-text-primary font-semibold text-lg">
                          Game #{game.id}
                        </h3>
                        <span className="text-text-muted text-sm">
                          {getGameName(game)}
                        </span>
                      </div>
                      <div className="flex gap-6 text-text-secondary text-sm">
                        <span>
                          <span className="text-text-muted">Date:</span> {formatDate(game.created_at)}
                        </span>
                        <span>
                          <span className="text-text-muted">Players:</span> {game.num_players}
                        </span>
                        <span>
                          <span className="text-text-muted">Winner:</span>{' '}
                          <span className="text-green-400 font-medium">{winnerName}</span>
                        </span>
                      </div>
                    </div>
                    <Link
                      to={`/games/${game.id}/live`}
                      className="rounded-lg px-4 h-9 flex items-center bg-brand text-white hover:bg-brand-600 shadow-sm"
                    >
                      View
                    </Link>
                  </div>
                </li>
              )
            })}
            {games.length === 0 && (
              <li className="text-text-secondary text-center py-12 bg-surface rounded-lg border border-border-subtle">
                No games yet in this lobby. Click "+ New Game" to start!
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}

