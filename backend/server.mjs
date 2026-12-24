import { MongoClient } from 'mongodb'
import { mkdir } from 'node:fs/promises'
import { createApp } from './api.mjs'

let uri = process.env.MONGODB_URI
let local
if (!uri && process.env.NODE_ENV === 'production') throw new Error('Set MONGODB_URI in production')
if (!uri) {
  // Keep demo data between restarts without needing a separate MongoDB service.
  const { MongoMemoryServer } = await import('mongodb-memory-server')
  await mkdir('.data', { recursive: true })
  local = await MongoMemoryServer.create({
    instance: { dbPath: '.data', storageEngine: 'wiredTiger' },
  })
  uri = local.getUri()
}
const client = await MongoClient.connect(uri, { writeConcern: { journal: true } })
const jobs = client.db('placement_tracker').collection('jobs')
const server = createApp(jobs).listen(3000, '127.0.0.1', () => {
  console.log('Open http://127.0.0.1:3000')
})
process.once('SIGINT', async () => {
  server.close()
  await client.close()
  await local?.stop({ doCleanup: false })
})
