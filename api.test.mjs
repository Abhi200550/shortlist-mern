import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { MongoClient } from 'mongodb'
import { createApp } from './api.mjs'

let db, client, server, url
before(async () => {
  db = await MongoMemoryServer.create()
  client = await MongoClient.connect(db.getUri())
  server = createApp(client.db('test').collection('jobs')).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  url = 'http://127.0.0.1:' + server.address().port
})
after(async () => {
  server?.close()
  await client?.close()
  await db?.stop()
})

function call(method, path = '', body) {
  return fetch(url + '/api/jobs' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('rejects incomplete or malformed input', async () => {
  for (const company of ['  ', 42, 'a'.repeat(81)]) {
    assert.equal((await call('POST', '', { company, role: 'Intern' })).status, 400)
  }
  assert.equal((await call('DELETE', '/bad-id')).status, 400)
})

test('create, change stage, read back and delete', async () => {
  const result = await call('POST', '', { company: ' Demo ', role: 'Intern' })
  assert.equal(result.status, 201)
  const job = await result.json()
  assert.equal(job.company, 'Demo')
  assert.equal(job.stage, 'Applied')
  const path = '/' + job._id
  assert.equal((await call('PATCH', path, { stage: 'Invalid' })).status, 400)
  assert.equal((await call('PATCH', path, { stage: 'Offer' })).status, 204)
  // Saving an unchanged value matches a document even when modifiedCount is zero.
  assert.equal((await call('PATCH', path, { stage: 'Offer' })).status, 204)
  const saved = await (await call('GET')).json()
  assert.equal(saved.length, 1)
  assert.equal(saved[0].stage, 'Offer')
  assert.equal((await call('DELETE', path)).status, 204)
  assert.equal((await call('PATCH', path, { stage: 'Offer' })).status, 404)
  assert.equal((await call('DELETE', path)).status, 404)
  assert.deepEqual(await (await call('GET')).json(), [])
})

test('two roles at one company can move through different stages', async () => {
  const company = 'Orbit Labs'
  const first = await call('POST', '', { company, role: 'Developer' })
  const second = await call('POST', '', { company, role: 'Tester' })
  const developer = await first.json()
  const tester = await second.json()
  const change = await call('PATCH', '/' + developer._id, { stage: 'Interview' })
  assert.equal(change.status, 204)
  const jobs = await (await call('GET')).json()
  assert.equal(jobs.find((job) => job._id === developer._id).stage, 'Interview')
  assert.equal(jobs.find((job) => job._id === tester._id).stage, 'Applied')
  await call('DELETE', '/' + developer._id)
  await call('DELETE', '/' + tester._id)
})

test('Chrome workflow on desktop and mobile', { skip: !process.env.UI_TEST }, async (t) => {
  const { chromium } = await import('playwright-core')
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1270, height: 850 } })
  page.setDefaultTimeout(5000)
  await page.goto(url)
  for (const [company, role, stage] of [
    ['Cedar Works', 'QA Intern', 'Rejected'],
    ['Pine Studio', 'Frontend Intern', 'Offer'],
    ['Orbit Labs', 'Software Developer', 'Interview'],
    ['River Tech', 'Backend Intern', 'Applied'],
  ]) {
    await page.getByLabel('Company', { exact: true }).fill(company)
    await page.getByLabel('Role', { exact: true }).fill(role)
    await page.getByText('+ Add application').click()
    await page.getByLabel('Stage for ' + role + ' at ' + company).selectOption(stage)
    await page.waitForSelector('form button:enabled')
  }
  await page.reload()
  await page.getByText('Interview · 1').waitFor()
  await page.screenshot({ path: 'preview.png', fullPage: true })
  await page.getByText('Interview · 1').click()
  assert.equal(await page.locator('article').count(), 1)
  await page.getByRole('searchbox').fill('Pine Studio')
  await page.getByText('No matches.', { exact: false }).waitFor()
  await page.getByRole('searchbox').fill('   dEvElOpEr  ')
  await page.getByLabel('Stage for Software Developer at Orbit Labs').waitFor()
  assert.equal(await page.locator('article').count(), 1)
  await page.setViewportSize({ width: 375, height: 800 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByText('Delete').click()
  await page.getByText('Interview · 0').waitFor()
})
