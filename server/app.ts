import { betterAuth } from 'better-auth'
import { getMigrations } from 'better-auth/db/migration'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { isIP } from 'node:net'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { taskStore } from './tasks.ts'

function getSecret(directory: string) {
  const path = join(directory, 'auth.key')
  if (!existsSync(path)) {
    writeFileSync(path, randomBytes(48).toString('base64url'), { flag: 'wx', mode: 0o600 })
  }
  return readFileSync(path, 'utf8').trim()
}

class BadRequest extends Error {}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw new BadRequest()
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > 1024 * 1024) throw new BadRequest()
    chunks.push(chunk)
  }
  const value = JSON.parse(Buffer.concat(chunks).toString())
  if (!value || Array.isArray(value) || typeof value !== 'object') throw new BadRequest()
  return value
}

function json(res: ServerResponse, status: number, data: unknown = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(data))
}

function servePage(path: string, res: ServerResponse) {
  const file = path === '/' ? '/index.html' : path
  const mime = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html'
  if (file !== '/index.html' && !/^\/assets\/[\w.-]+\.(js|css)$/.test(file)) return json(res, 404)
  if (!existsSync('dist' + file)) return json(res, 404)
  res.writeHead(200, { 'Content-Type': mime + '; charset=utf-8' })
  res.end(readFileSync('dist' + file))
}

export async function makeApp(directory: string, port: number, publicOrigin?: string) {
  const origin = publicOrigin ?? 'http://127.0.0.1:' + port
  const site = new URL(origin)
  if (publicOrigin !== undefined && (site.protocol !== 'https:' || site.origin !== origin)) {
    throw new Error('PUBLIC_ORIGIN must be an HTTPS origin without a path')
  }
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(join(directory, 'tracker.sqlite'))
  if (publicOrigin) db.exec('PRAGMA max_page_count = 32768')
  const options = {
    database: db,
    baseURL: origin,
    secret: getSecret(directory),
    emailAndPassword: { enabled: true },
    session: { expiresIn: 7 * 86400, disableSessionRefresh: true },
    advanced: {
      useSecureCookies: origin.startsWith('https:'),
      cookiePrefix: 'tracker-' + port,
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' as const }
    },
    rateLimit: {
      enabled: true,
      customRules: {
        '/sign-in/email': { window: 60, max: 5 },
        '/sign-up/email': { window: 600, max: 5 }
      }
    },
    logger: { disabled: true }
  }
  const { runMigrations } = await getMigrations(options)
  await runMigrations()
  const auth = betterAuth(options)
  const tasks = taskStore(db)

  async function handle(req: IncomingMessage, res: ServerResponse) {
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
    const method = req.method!
    const path = req.url!
    // В публичном режиме Caddy заменяет адрес клиента и протокол на свои значения.
    const client = publicOrigin ? req.headers['x-real-ip'] : req.socket.remoteAddress
    if (typeof client !== 'string' || !isIP(client) ||
        (publicOrigin && (req.socket.remoteAddress !== '127.0.0.1' || req.headers['x-forwarded-proto'] !== 'https')) ||
        req.headers.host !== site.host) return json(res, 403)

    // По внешней ссылке отдаем только публичную HTML-страницу без данных пользователя.
    if (method === 'GET' && (path === '/' || path === '/index.html')) return servePage(path, res)

    if ((req.headers.origin && req.headers.origin !== origin) ||
        (method !== 'GET' && req.headers.origin !== origin) ||
        req.headers['sec-fetch-site'] === 'cross-site') return json(res, 403)
    if (!path.startsWith('/api/')) return method === 'GET' ? servePage(path, res) : json(res, 405)

    const headers = new Headers({ cookie: req.headers.cookie ?? '' })
    if (method === 'POST' && ['/api/auth/sign-in/email', '/api/auth/sign-up/email', '/api/auth/sign-out'].includes(path)) {
      const { email, password, rememberMe } = await readBody(req)
      if (!path.endsWith('/sign-out') && (typeof email !== 'string' || typeof password !== 'string'
          || email.length > 254 || password.length > 128 || !password)) return json(res, 400)
      headers.set('origin', origin)
      headers.set('content-type', 'application/json')
      headers.set('x-forwarded-for', client)
      const response = await auth.handler(new Request(origin + path, {
        method, headers, body: JSON.stringify({ email, password, name: 'Пользователь', rememberMe: rememberMe === true })
      }))
      res.setHeader('Set-Cookie', response.headers.getSetCookie())
      // Браузеру нужен только результат и HttpOnly cookie, без токена в JSON.
      return json(res, response.status)
    }

    const session = await auth.api.getSession({ headers })
    if (path === '/api/session' && method === 'GET') {
      return json(res, 200, session ? {
        email: session.user.email, expiresAt: session.session.expiresAt
      } : null)
    }
    if (!session) return json(res, 401)
    const match = /^\/api\/tasks(?:\/([\w-]+))?$/.exec(path)
    if (!match) return json(res, 404)
    const body = ['POST', 'PATCH'].includes(method) ? await readBody(req) : {}
    const result = tasks(session.user.id, method, match[1], body)
    json(res, result.code, result.data)
  }

  const server = createServer((req, res) => {
    handle(req, res).catch(error => {
      if (!res.headersSent) json(res, error instanceof BadRequest || error instanceof SyntaxError ? 400 : 500)
      else res.end()
    })
  })
  server.on('close', () => db.close())
  return server
}
