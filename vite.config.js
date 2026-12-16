import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import countriesHandler from './netlify/functions/countries.mjs'

// Serves /api/countries from the same Netlify Function code during
// `npm run dev` and `npm run preview`, so the API key stays server-side
// locally too (it is read from .env, never exposed to the browser).
function countriesApi() {
  const middleware = async (req, res) => {
    try {
      const request = new Request(new URL(req.originalUrl, 'http://localhost'), {
        method: req.method,
      })
      const response = await countriesHandler(request)
      res.statusCode = response.status
      response.headers.forEach((value, key) => res.setHeader(key, value))
      res.end(await response.text())
    } catch {
      res.statusCode = 500
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ errors: [{ message: 'Local API proxy failed.' }] }))
    }
  }
  return {
    name: 'countries-api',
    configureServer(server) {
      server.middlewares.use('/api/countries', middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/countries', middleware)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load every variable from .env (no VITE_ prefix filter) for server use only.
  const env = loadEnv(mode, process.cwd(), '')
  // (Guarded: assigning undefined to process.env would store the string "undefined".)
  for (const name of ['API_URL', 'API_KEY']) {
    if (env[name] && !process.env[name]) process.env[name] = env[name]
  }

  return {
    plugins: [react(), countriesApi()],
  }
})
