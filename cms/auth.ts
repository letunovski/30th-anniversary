import type { IncomingMessage, ServerResponse } from 'node:http'
import { createOAuthDeviceAuth } from '@octokit/auth-oauth-device'

export async function githubLogin(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET' || req.headers['sec-fetch-site'] !== 'same-origin') {
    res.writeHead(403).end()
    return
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store',
    'X-Accel-Buffering': 'no',
  })

  const send = (data: object) => res.write(`data: ${JSON.stringify(data)}\n\n`)
  const auth = createOAuthDeviceAuth({
    clientId: process.env.GITHUB_CLIENT_ID || 'Ov23li3O4gJztetzD8Oh',
    scopes: ['public_repo'],
    onVerification({ user_code }) {
      send({ code: user_code })
    },
  })

  try {
    const { token } = await auth({ type: 'oauth' })
    send({ token })
  } catch {
    send({ error: 'Вход не подтверждён. Откройте окно входа заново.' })
  } finally {
    res.end()
  }
}
