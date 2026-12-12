import { defineConfig, type ViteDevServer, type PreviewServer } from 'vite'
import react from '@vitejs/plugin-react'
import advisor from './api/advisor.js'

// Both local commands mount the very same handler as Vercel.
function attach(server: ViteDevServer | PreviewServer) {
  server.middlewares.use('/api/advisor', async (req, res) => {
    const chunks: Buffer[] = []
    let size = 0
    try {
      for await (const chunk of req) {
        size += chunk.length
        if (size > 190000) {
          res.writeHead(413)
          res.end()
          return
        }
        chunks.push(chunk)
      }
      const result = await advisor.fetch(
        new Request('http://localhost/api/advisor', {
          method: req.method,
          headers: {
            'Content-Type': req.headers['content-type'] ?? '',
            authorization: req.headers.authorization ?? '',
          },
          body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
        }),
      )
      res.writeHead(result.status, Object.fromEntries(result.headers))
      res.end(Buffer.from(await result.arrayBuffer()))
    } catch {
      res.writeHead(400)
      res.end()
    }
  })
}
export default defineConfig({
  plugins: [react(), { name: 'advisor', configureServer: attach, configurePreviewServer: attach }],
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
})
