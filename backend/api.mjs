import express from 'express'
import { ObjectId } from 'mongodb'

import { stages } from '../shared/stages.mjs'

export function createApp(jobs) {
  const app = express()
  app.use(express.json({ limit: '8kb' }))
  app.use(express.static('dist'))

  app.get('/api/jobs', async (req, res) => {
    res.json(await jobs.find().sort({ createdAt: -1 }).toArray())
  })

  app.post('/api/jobs', async (req, res) => {
    const clean = (value) => (typeof value === 'string' ? value.trim() : '')
    const company = clean(req.body?.company)
    const role = clean(req.body?.role)
    if (!company || !role || company.length > 80 || role.length > 80) {
      return res
        .status(400)
        .json({ error: 'Enter a company and role, up to 80 characters each.' })
    }
    const job = { company, role, stage: stages[0], createdAt: new Date() }
    await jobs.insertOne(job)
    res.status(201).json(job)
  })

  app.param('id', (req, res, next, value) => {
    if (!ObjectId.isValid(value)) return res.status(400).json({ error: 'Invalid ID.' })
    req.jobId = new ObjectId(value)
    next()
  })

  app.patch('/api/jobs/:id', async (req, res) => {
    const stage = req.body?.stage
    if (!stages.includes(stage)) return res.status(400).json({ error: 'Unknown stage.' })
    const result = await jobs.updateOne({ _id: req.jobId }, { $set: { stage } })
    res.sendStatus(result.matchedCount ? 204 : 404)
  })

  app.delete('/api/jobs/:id', async (req, res) => {
    const result = await jobs.deleteOne({ _id: req.jobId })
    res.sendStatus(result.deletedCount ? 204 : 404)
  })

  app.use((err, req, res, next) => {
    res.status(err.status || 500).json({ error: 'Could not process this request.' })
  })
  return app
}
