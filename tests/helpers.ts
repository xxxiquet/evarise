import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { makeApp } from '../server/app.ts'

export async function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'tracker-test-'))
  const probe = createServer().listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const address = probe.address()
  if (!address || typeof address === 'string') throw Error('Нет свободного порта')
  const port = address.port
  probe.close()
  await once(probe, 'close')
  async function start() {
    const server = await makeApp(directory, port)
    server.listen(port, '127.0.0.1')
    await once(server, 'listening')
    return server
  }
  let server = await start()
  async function close() {
    const closed = once(server, 'close')
    server.close()
    server.closeAllConnections()
    await closed
  }
  return {
    origin: 'http://127.0.0.1:' + port,
    directory,
    close,
    async restart() {
      await close()
      server = await start()
    }
  }
}
