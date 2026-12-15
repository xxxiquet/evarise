import { makeApp } from './app.ts'

const port = Number(process.env.PORT ?? 4173)
const server = await makeApp('.local/data', port)
server.listen(port, '127.0.0.1', () => console.log('Evarise - http://127.0.0.1:' + port))
