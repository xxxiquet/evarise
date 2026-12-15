import { makeApp } from './app.ts'

const port = Number(process.env.PORT ?? 4173)
const origin = process.env.PUBLIC_ORIGIN
const server = await makeApp(process.env.STATE_DIRECTORY ?? '.local/data', port, origin)
server.listen(port, '127.0.0.1', () => console.log('Evarise - ' + (origin ?? 'http://127.0.0.1:' + port)))
