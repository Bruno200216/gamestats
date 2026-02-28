import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export default function NewGameChooser() {
  const navigate = useNavigate()
  
  // Redirect directly to Pocha since it's the only game type
  useEffect(() => {
    navigate('/new/pocha', { replace: true })
  }, [navigate])

  return null
}