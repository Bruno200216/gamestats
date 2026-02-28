import React from 'react'
import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <div className="min-h-screen" style={{ fontFamily: 'system-ui, sans-serif' }}>
      <div className="max-w-5xl mx-auto p-6">
        <h1 className="text-text-primary text-3xl">GAMESTATS · Pocha</h1>
        <div className="grid grid-cols-2 gap-4 mt-6">
          <Link to="/new" className="bg-brand text-white rounded-lg shadow-md px-4 py-3 text-center font-semibold">New Game</Link>
          <Link to="/players" className="bg-brand text-white rounded-lg shadow-md px-4 py-3 text-center font-semibold">Players</Link>
          <Link to="/games" className="bg-brand text-white rounded-lg shadow-md px-4 py-3 text-center font-semibold">Games</Link>
          <Link to="/lobbies" className="bg-brand text-white rounded-lg shadow-md px-4 py-3 text-center font-semibold">Lobbies</Link>
          <Link to="/players?new=1" className="bg-brand text-white rounded-lg shadow-md px-4 py-3 text-center font-semibold">New Player</Link>
        </div>
      </div>
    </div>
  )
}


