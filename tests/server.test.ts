import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { fixture } from './helpers.ts'
import { makeApp } from '../server/app.ts'
import { request } from 'node:http'
import { once } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'

test('HTTPS через локальный прокси, проверка адреса и защищенный сеанс', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'tracker-proxy-'))
  const host = 'tasks.example.test'
  const origin = 'https://' + host
  await assert.rejects(makeApp(directory, 4173, 'http://' + host), /HTTPS/)
  const server = await makeApp(directory, 4173, origin)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close() })
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const port = address.port
  function signup(headers: Record<string, string>) {
    return new Promise<{ status: number, cookies: string }>((resolve, reject) => {
      const req = request({
        host: '127.0.0.1', port, path: '/api/auth/sign-up/email', method: 'POST',
        headers: { host, origin, 'content-type': 'application/json', 'x-real-ip': '192.0.2.1',
          'x-forwarded-proto': 'https', ...headers }
      }, res => {
        res.resume()
        res.on('end', () => resolve({ status: res.statusCode!, cookies: (res.headers['set-cookie'] ?? []).join(' ') }))
      })
      req.on('error', reject)
      req.end(JSON.stringify({ email: 'demo@example.test', password: randomUUID() }))
    })
  }
  for (const field of ['host', 'origin', 'x-real-ip', 'x-forwarded-proto']) {
    assert.equal((await signup({ [field]: 'invalid' })).status, 403)
  }
  const result = await signup({})
  assert.equal(result.status, 200)
  assert.match(result.cookies, /; Secure/i)
  assert.match(result.cookies, /; HttpOnly/i)
})

test('Сеансы, изоляция учетных записей, проверка данных и сохранность после перезапуска', async t => {
  const server = await fixture()
  t.after(server.close)
  const { origin } = server
  const password = randomUUID()
  const email = 'first@example.test'
  const signup = '/auth/sign-up/email'
  const signin = '/auth/sign-in/email'
  const path = '/tasks'

  async function call(url: string, method = 'GET', cookie = '', data?: object, from = origin) {
    return fetch(origin + '/api' + url, {
      method, headers: { cookie, origin: from, 'content-type': 'application/json', connection: 'close' },
      body: JSON.stringify(data)
    })
  }
  function cookies(response: Response) {
    return response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  }

  const registration = await call(signup, 'POST', '', { email, password, rememberMe: true })
  assert.equal(registration.status, 200)
  assert.deepEqual(await registration.json(), {})
  const cookie = cookies(registration)
  const attributes = registration.headers.getSetCookie().join(' ')
  assert.ok(/httponly/i.test(attributes) && /samesite=lax/i.test(attributes) && /max-age=/i.test(attributes))
  const other = await call(signup, 'POST', '', { email: 'second@example.test', password })
  assert.equal(other.status, 200)
  const second = cookies(other)
  const db = new DatabaseSync(join(server.directory, 'tracker.sqlite'))
  t.after(() => db.close())
  const hashes = db.prepare('select password from account').all()
  assert.equal(hashes.length, 2)
  assert.ok(hashes.every(h => h.password && h.password !== password))
  assert.ok(hashes[0].password !== hashes[1].password)

  for (const data of [{}, { title: '  ' }, { title: 9 }, { title: 'X', due: '2025-02-29' },
    { title: 'X', owner: 'fake' }, { title: 'X', status: 'Other' }, { title: 'X', description: {} }]) {
    assert.equal((await call(path, 'POST', cookie, data)).status, 400)
  }
  const input = { title: '   <b>Тест</b>   ', due: '2028-02-29' }
  assert.equal((await call(path, 'POST', cookie, input, 'http://other.test')).status, 403)
  assert.equal((await call(signin, 'POST', '', { email, password }, 'http://other.test')).status, 403)
  const add = await call(path, 'POST', cookie, input)
  assert.equal(add.status, 201)
  const task = await add.json()
  assert.equal(task.title, input.title.trim())
  assert.equal(task.status, 'К выполнению')
  const item = path + '/' + task.id
  for (const method of ['GET', 'PATCH', 'DELETE']) {
    const data = method === 'PATCH' ? { title: 'Новое' } : undefined
    assert.equal((await call(item, method, '', data)).status, 401)
    assert.equal((await call(item, method, second, data)).status, 404)
  }
  assert.equal((await call(path)).status, 401)
  assert.equal((await call(path, 'POST', '', input)).status, 401)
  assert.deepEqual(await (await call(path, 'GET', second)).json(), [])
  const list = await call(path, 'GET', cookie)
  assert.match(list.headers.get('cache-control')!, /no-store/)
  assert.deepEqual(await list.json(), [task])
  assert.equal((await call(item, 'PATCH', cookie, { title: ' ' })).status, 400)
  const patch = { status: 'В работе' }
  assert.deepEqual(await (await call(item, 'PATCH', cookie, patch)).json(), { ...task, ...patch })
  await server.restart()
  assert.deepEqual(await (await call(item, 'GET', cookie)).json(), { ...task, ...patch })

  assert.equal((await call('/auth/sign-out', 'POST', cookie, {})).status, 200)
  assert.equal((await call(path, 'GET', cookie)).status, 401)
  const login = await call(signin, 'POST', '', { email, password, rememberMe: false })
  assert.equal(login.status, 200)
  assert.ok(login.headers.getSetCookie().some(c => c.includes('session_token') && !/max-age=/i.test(c)))
  assert.equal((await call(item, 'GET', cookies(login))).status, 200)
  db.exec('UPDATE session SET expiresAt = 1')
  assert.equal((await call(path, 'GET', cookies(login))).status, 401)
  const bad = await call(signin, 'POST', '', { email, password: randomUUID() })
  const unknown = await call(signin, 'POST', '', { email: 'nobody@example.test', password })
  assert.equal(bad.status, 401)
  assert.equal(unknown.status, bad.status)
  assert.deepEqual(await bad.json(), await unknown.json())
  for (let i = 0; i < 2; i++) await call(signin, 'POST', '', { email, password: randomUUID() })
  assert.equal((await call(signin, 'POST', '', { email, password })).status, 429)
})
