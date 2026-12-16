import { useEffect, useState } from 'react'

const STORAGE_KEY = 'theme'
const systemQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

function savedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'dark' || value === 'light' ? value : null
  } catch {
    return null // storage blocked (e.g. private mode): just don't remember
  }
}

// Light/dark theme. Starts from what index.html already applied (saved
// choice, else the device setting) and follows device changes until the
// user picks a theme themselves.
export function useTheme() {
  const [theme, setThemeState] = useState(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const query = systemQuery()
    const onChange = (e) => {
      if (!savedTheme()) setThemeState(e.matches ? 'dark' : 'light')
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const setTheme = (next) => {
    setThemeState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore: the theme still applies for this visit
    }
  }

  return [theme, setTheme]
}
