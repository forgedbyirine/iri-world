let minute = 0
let requests = 0

export default async function chat(req, res, key = process.env.OPENAI_API_KEY) {
  function reply(code, body = {}) {
    res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(body))
  }
  if (req.method === 'GET') return reply(200, { ready: Boolean(key) })
  if (req.method !== 'POST') return reply(405)
  if (!key) return reply(503)
  if (req.headers['sec-fetch-site'] === 'cross-site' ||
      !req.headers['content-type']?.startsWith('application/json')) return reply(403)
  let input
  try {
    let raw = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 16000) return reply(413)
    }
    const messages = JSON.parse(raw)
    if (!Array.isArray(messages) || !messages.length || messages.length > 7 ||
        messages.some(m => !['assistant','user'].includes(m.role) ||
          typeof m.content !== 'string' || !m.content.trim() || m.content.length > 1500) ||
        messages.at(-1).role !== 'user') return reply(400)
    input = messages.map(({ role, content }) => ({ role, content }))
  } catch { return reply(400) }

  // Per-instance guard. Also apply a deployment-wide limit on public hosts.
  const now = Math.floor(Date.now() / 60000)
  if (minute !== now) { minute = now; requests = 0 }
  if (++requests > 15) return reply(429)
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-5.4-mini', store: false, max_output_tokens: 300, input,
        instructions: 'You are a friendly AI on a tiny phone in IRI-WORLD. Use short plain text replies, ideally under 60 words. Do not impersonate the site owner. The phone has a camera with local capture only and Snake on the right screen.',
      }),
      signal: AbortSignal.timeout(20000),
    })
    if (!response.ok) return reply(response.status === 429 ? 429 : 502)
    const data = await response.json()
    const text = data.output.flatMap(item => item.content ?? [])
      .filter(part => part.type === 'output_text').map(part => part.text).join('\n')
    if (!text) return reply(502)
    return reply(200, { text })
  } catch { return reply(502) }
}
