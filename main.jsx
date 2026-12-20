import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const stages = ['Applied', 'Interview', 'Offer', 'Rejected']

async function request(path = '', method = 'GET', body) {
  const response = await fetch('/api/jobs' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!response.ok) {
    if (response.status === 404) throw Error('Application no longer exists. Refresh the page.')
    throw Error((await response.json()).error)
  }
  if (response.status !== 204) return response.json()
}

function Tracker() {
  const [jobs, setJobs] = useState([])
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)

  async function run(action) {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => { run(async () => setJobs(await request())) }, [])

  function add(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    run(async () => {
      const job = await request('', 'POST', data)
      setJobs([job, ...jobs])
      setQuery('')
      setFilter('All')
      form.reset()
    })
  }

  function update(id, stage) {
    run(async () => {
      await request('/' + id, 'PATCH', { stage })
      setJobs(jobs.map(job => job._id === id ? { ...job, stage } : job))
    })
  }

  function remove(job) {
    if (!confirm('Delete the application for ' + job.role + ' at ' + job.company + '?')) return
    run(async () => {
      await request('/' + job._id, 'DELETE')
      setJobs(jobs.filter(item => item._id !== job._id))
    })
  }

  const visible = jobs.filter(job =>
    (filter === 'All' || job.stage === filter) &&
    (job.company + ' ' + job.role).toLowerCase().includes(query.trim().toLowerCase())
  )

  return <main>
    <header><strong><b>✓</b> Shortlist</strong>Placement tracker</header>
    <h1>My applications</h1>
    <form onSubmit={add}>
      <label>Company<input required maxLength={80} name="company" placeholder="Company name" /></label>
      <label>Role<input required maxLength={80} name="role" placeholder="Job title" /></label>
      <button disabled={busy}>+ Add application</button>
    </form>
    {error && <p role="alert">{error}</p>}
    <section>
      <nav>{['All', ...stages].map(stage =>
        <button key={stage} aria-pressed={stage === filter} onClick={() => setFilter(stage)}>
          {stage} · {jobs.filter(j => stage === 'All' || j.stage === stage).length}
        </button>)}</nav>
      <input type="search" aria-label="Search applications" placeholder="Search company or role" value={query}
        onChange={event => setQuery(event.target.value)} />
    </section>
    <div className="list">
      {!visible.length && <p>{busy ? 'Loading…' : jobs.length ? 'No matches. Try another filter.' : 'Add your first application above.'}</p>}
      {visible.map(job => <article key={job._id}>
        <b>{job.company[0].toUpperCase()}</b>
        <div><strong>{job.role}</strong>{job.company}</div>
        <time>Added {new Date(job.createdAt).toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'})}</time>
        <select disabled={busy} aria-label={'Stage for ' + job.company} value={job.stage}
          onChange={event => update(job._id, event.target.value)}>
          {stages.map(stage => <option key={stage}>{stage}</option>)}
        </select>
        <button disabled={busy} onClick={() => remove(job)}>Delete</button>
      </article>)}
    </div>
  </main>
}

createRoot(document.getElementById('root')).render(<Tracker />)
