// Mały serwer aplikacji (działa razem z `npm run dev` i `npm run preview`):
//   GET/PUT /api/dane – dane książki w pliku data-ksiazki/ksiazka.json
import { dataVersion, mergeData, readData, writeData } from './data.js'

const MAX_BODY = 25 * 1024 * 1024

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const c of req) {
    size += c.length
    if (size > MAX_BODY) throw Object.assign(new Error('Za dużo danych.'), { status: 413 })
    chunks.push(c)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

// Przyjmujemy tylko zapytania z tej aplikacji, z tego komputera lub z domowej sieci.
function isLocal(req) {
  const host = req.headers.host || ''
  if (!/^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(host)) return false
  const { origin } = req.headers
  return !origin || origin === `http://${host}`
}

export function bookApi() {
  const handler = async (req, res, next) => {
    const url = req.url.split('?')[0]
    if (url !== '/api/dane') return next()
    const send = (status, body) => {
      res.statusCode = status
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(body))
    }
    try {
      if (!isLocal(req)) return send(403, { error: 'Brak dostępu.' })
      if (req.method === 'GET') {
        res.setHeader('X-Wersja', dataVersion())
        res.setHeader('Cache-Control', 'no-store')
        return send(200, readData())
      }
      if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'Zły format danych.' })
      if (req.method === 'PUT') {
        const patch = await readBody(req)
        const before = dataVersion()
        writeData(mergeData(readData(), patch))
        return send(200, { before, after: dataVersion() })
      }
      return send(405, { error: 'Nieobsługiwana operacja.' })
    } catch (e) {
      if (!e.status) console.error('[książka]', e.message)
      return send(e.status || 500, { error: e.status ? e.message : 'Coś poszło nie tak. Szczegóły są w terminalu.' })
    }
  }
  return {
    name: 'ksiazka-api',
    configureServer: (s) => { s.middlewares.use(handler) },
    configurePreviewServer: (s) => { s.middlewares.use(handler) },
  }
}
