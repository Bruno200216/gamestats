import React from 'react'
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom'
import MainLayout from './MainLayout'
import PlayersPage from './PlayersPage'
import GamesPage from './GamesPage'
import LobbiesPage from './LobbiesPage'
import LobbyDetailPage from './LobbyDetailPage'
import NewGameChooser from './NewGameChooser'
import NewPochaWizard from './NewPochaWizard'
import PochaLive from './PochaLive'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />} />
        <Route path="/players" element={<PlayersPage />} />
        <Route path="/games" element={<GamesPage />} />
        <Route path="/lobbies" element={<LobbiesPage />} />
        <Route path="/lobbies/:id" element={<LobbyDetailPage />} />
        <Route path="/new" element={<NewGameChooser />} />
        <Route path="/new/pocha" element={<NewPochaWizard />} />
        <Route path="/games/:id/live" element={<PochaLive />} />
      </Routes>
    </BrowserRouter>
  )
}


