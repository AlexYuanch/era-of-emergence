import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { competitionServer } from './service'
const file = resolve(
  process.env.ARENA_DB ?? resolve(homedir(), '.local', 'share', 'era-of-emergence', 'arena.sqlite'),
)
mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
const port = Number(process.env.ARENA_PORT ?? 8787)
const server = competitionServer({ file, origins: process.env.ARENA_ORIGINS?.split(',').map(x => x.trim()) })
server.listen(port, '127.0.0.1', () => console.log('Arena API · http://127.0.0.1:' + port + '/v1/health'))
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close())
