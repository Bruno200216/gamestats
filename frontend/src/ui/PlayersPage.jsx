import React, { useEffect, useMemo, useState } from 'react'
import BackButton from './BackButton'
import { API } from '../config'

export default function PlayersPage({ embedded = false }) {
  const url = new URL(window.location.href)
  const openNew = url.searchParams.get('new') === '1'

  const [players, setPlayers] = useState([])
  const [name, setName] = useState('')
  const [editing, setEditing] = useState(null)
  const [nameError, setNameError] = useState('')

  const load = async () => {
    const p = await fetch(`${API}/players`).then(r => r.json())
    setPlayers(p)
  }
  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault()
    setNameError('')
    
    const trimmedName = name.trim()
    if (!trimmedName) return

    // Check if player name already exists (only when creating)
    if (!editing) {
      const exists = players.find(p => p.name.toLowerCase() === trimmedName.toLowerCase())
      if (exists) {
        setNameError(`Player "${trimmedName}" already exists`)
        return
      }
    }

    const body = JSON.stringify({ name: trimmedName })
    if (editing) {
      await fetch(`${API}/players/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body })
    } else {
      const res = await fetch(`${API}/players`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
      if (!res.ok) {
        const error = await res.json()
        setNameError(error.error || 'Failed to create player')
        return
      }
    }
    setName('')
    setEditing(null)
    load()
  }

  const remove = async (player) => {
    if (!confirm(`Delete ${player.name}?`)) return
    const res = await fetch(`${API}/players/${player.id}`, { method: 'DELETE' })
    if (res.status === 409) {
      const data = await res.json()
      alert(data.error || 'Cannot delete player used in games.')
    }
    load()
  }

  useEffect(() => {
    if (openNew) {
      const t = setTimeout(() => {
        const el = document.getElementById('player-name-input')
        el && el.focus()
      }, 50)
      return () => clearTimeout(t)
    }
  }, [openNew])

  const content = (
    <>
      {!embedded && <h1 className="text-text-primary text-2xl mb-4">Players</h1>}
      <form onSubmit={submit} className="bg-surface-elevated rounded-lg p-4 mb-4 border border-border-subtle shadow-sm">
        <div className="flex gap-2">
          <input 
            id="player-name-input" 
            value={name} 
            onChange={e => { setName(e.target.value); setNameError('') }} 
            placeholder="Player name" 
            className="flex-1 bg-surface rounded-lg px-4 h-10 text-text-primary border border-border-subtle focus:border-border-focus outline-none" 
          />
          <button className="bg-brand text-white rounded-lg px-5 h-10 font-medium hover:bg-brand-600 shadow-sm">
            {editing ? 'Save' : '+ Add Player'}
          </button>
          {editing && (
            <button 
              type="button" 
              className="rounded-lg px-4 h-10 border border-border-subtle text-text-secondary hover:text-text-primary hover:border-border-strong" 
              onClick={() => { setEditing(null); setName(''); setNameError('') }}
            >
              Cancel
            </button>
          )}
        </div>
        {nameError && <p className="text-negative text-sm mt-2">{nameError}</p>}
      </form>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {players.map(p => (
          <div key={p.id} className="bg-surface rounded-lg border border-border-subtle p-4 hover:border-border-strong transition-all shadow-sm">
            <div className="mb-3">
              <h3 className="text-text-primary font-bold text-xl mb-2">{p.name}</h3>
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-text-muted text-sm">Games Played:</span>
                  <span className="text-text-primary font-medium">{p.total_games || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-text-muted text-sm">Games Won:</span>
                  <span className="text-green-400 font-medium">{p.total_wins || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-text-muted text-sm">Avg Points:</span>
                  <span className="text-blue-400 font-medium">{p.average_points?.toFixed?.(1) || '0.0'}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-3 pt-3 border-t border-border-subtle">
              <button 
                className="flex-1 rounded-lg px-3 py-2 text-sm border border-border-subtle text-text-primary hover:border-border-strong" 
                onClick={() => { setEditing(p); setName(p.name) }}
              >
                Edit
              </button>
              <button 
                className="flex-1 rounded-lg px-3 py-2 text-sm bg-negative text-white hover:opacity-90 shadow-sm" 
                onClick={() => remove(p)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {players.length === 0 && (
          <div className="col-span-full text-text-secondary text-center py-12 bg-surface rounded-lg border border-border-subtle">
            No players yet. Add your first player above!
          </div>
        )}
      </div>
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


