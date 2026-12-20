// The separate Vite instance leaves shared project files and the main dev port untouched.
import { createServer } from 'vite'
const server = await createServer({
  cacheDir: 'output/competition/vite-cache',
  server: { host: '127.0.0.1', port: 5186, strictPort: true },
})
await server.listen()
server.printUrls()
