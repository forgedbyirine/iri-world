import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import chat from './api/chat.js'
import { installFeedback } from './server/feedback.js'

export default defineConfig(({ mode }) => {
  const key = loadEnv(mode, process.cwd(), 'OPENAI_API_KEY').OPENAI_API_KEY
  const code = loadEnv(mode, process.cwd(), 'IRI_LOCAL_CODE').IRI_LOCAL_CODE
  function installLocalUnlock(server) {
    const issueSession = installFeedback(server)
    let failures = 0, until = 0
    server.middlewares.use('/api/local-unlock', async (req, res) => {
      res.setHeader('Cache-Control', 'no-store')
      if (!code || req.method !== 'POST' || req.headers['content-type'] !== 'application/json')
        return res.writeHead(403).end()
      if (Date.now() > until) {
        failures = 0
        until = Date.now() + 60000
      }
      if (failures >= 8) return res.writeHead(429).end()
      let body = ''
      try {
        req.setEncoding('utf8')
        for await (const chunk of req) {
          body += chunk
          if (body.length > 2048) return res.writeHead(413).end()
        }
        if (JSON.parse(body).password === code) return res.writeHead(204,{'X-Owner':issueSession()}).end()
      } catch { return res.writeHead(400).end() }
      failures++
      res.writeHead(403).end()
    })
  }
  function installChat(server) {
    server.middlewares.use('/api/chat', (req, res) => chat(req, res, key))
  }
  return {
    plugins: [react(), { name:'local-owner', configureServer:installLocalUnlock,
      configurePreviewServer(server){installFeedback(server)} },
      { name: 'phone-chat', configureServer: installChat, configurePreviewServer: installChat }],
  }
})
