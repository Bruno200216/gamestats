import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import GamesPage from './GamesPage'
import LobbiesPage from './LobbiesPage'
import PlayersPage from './PlayersPage'

export default function MainLayout() {
  const [activeTab, setActiveTab] = useState('games')

  return (
    <div className="min-h-screen bg-bg-base">
      {/* Header with Title and New Game Button */}
      <div className="bg-bg-muted border-b border-border-subtle shadow-sm">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between py-5">
            <div className="flex items-center gap-4">
              <h1 className="text-text-primary text-3xl font-bold tracking-tight">
                GAMESTATS <span className="text-brand">· Pocha</span>
              </h1>
              <Link
                to="/new"
                className="rounded-lg px-5 py-2.5 bg-brand text-white font-medium hover:bg-brand-600 shadow-md hover:shadow-lg"
              >
                + New Game
              </Link>
            </div>
          </div>
          
          {/* Tabs Navigation */}
          <div className="flex gap-2 -mb-px">
            <button
              onClick={() => setActiveTab('games')}
              className={`px-6 py-3 border-b-2 font-medium transition-all ${
                activeTab === 'games'
                  ? 'border-brand text-brand'
                  : 'border-transparent text-text-secondary hover:text-text-primary hover:border-border-strong'
              }`}
            >
              Games
            </button>
            <button
              onClick={() => setActiveTab('lobbies')}
              className={`px-6 py-3 border-b-2 font-medium transition-all ${
                activeTab === 'lobbies'
                  ? 'border-brand text-brand'
                  : 'border-transparent text-text-secondary hover:text-text-primary hover:border-border-strong'
              }`}
            >
              Lobbies
            </button>
            <button
              onClick={() => setActiveTab('players')}
              className={`px-6 py-3 border-b-2 font-medium transition-all ${
                activeTab === 'players'
                  ? 'border-brand text-brand'
                  : 'border-transparent text-text-secondary hover:text-text-primary hover:border-border-strong'
              }`}
            >
              Players
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="max-w-6xl mx-auto p-6">
        {activeTab === 'games' && <GamesContent />}
        {activeTab === 'lobbies' && <LobbiesContent />}
        {activeTab === 'players' && <PlayersContent />}
      </div>
    </div>
  )
}

function GamesContent() {
  return <GamesPage embedded={true} />
}

function LobbiesContent() {
  return <LobbiesPage embedded={true} />
}

function PlayersContent() {
  return <PlayersPage embedded={true} />
}