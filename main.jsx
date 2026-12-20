import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

import { stages } from './stages.mjs'

async function request(path = '', method = 'GET', body) {
  const response = await fetch('/api/jobs' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    if (response.status === 404) throw Error('Application no longer exists. Refresh the page.')
    throw Error((await response.json()).error)
  }
  if (response.status !== 204) return response.json()
}

function ApplicationRow({ job, busy, onStageChange, onDelete }) {
  const description = job.role + ' at ' + job.company
  const date = new Date(job.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return (
    <article>
      <b aria-hidden="true">{job.company[0].toUpperCase()}</b>
      <div>
        <strong>{job.role}</strong>
        {job.company}
      </div>
      <time dateTime={job.createdAt}>Added {date}</time>
      <select
        disabled={busy}
        aria-label={'Stage for ' + description}
        value={job.stage}
        onChange={(event) => onStageChange(job._id, event.target.value)}
      >
        {stages.map((stage) => (
          <option key={stage}>{stage}</option>
        ))}
      </select>
      <button
        disabled={busy}
        aria-label={'Delete ' + description}
        onClick={() => onDelete(job)}
      >
        Delete
      </button>
    </article>
  )
}

function Tracker() {
  const [jobs, setJobs] = useState([])
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)

  async function runRequest(action) {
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

  useEffect(() => {
    runRequest(async () => setJobs(await request()))
  }, [])

  function addApplication(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    runRequest(async () => {
      const job = await request('', 'POST', data)
      setJobs([job, ...jobs])
      setQuery('')
      setFilter('All')
      form.reset()
    })
  }

  function changeStage(id, stage) {
    runRequest(async () => {
      await request('/' + id, 'PATCH', { stage })
      setJobs(jobs.map((job) => (job._id === id ? { ...job, stage } : job)))
    })
  }

  function deleteApplication(job) {
    if (!confirm('Delete the application for ' + job.role + ' at ' + job.company + '?')) return
    runRequest(async () => {
      await request('/' + job._id, 'DELETE')
      setJobs(jobs.filter((item) => item._id !== job._id))
    })
  }

  const search = query.trim().toLowerCase()
  const visible = jobs.filter((job) => {
    const matchesStage = filter === 'All' || job.stage === filter
    const details = (job.company + ' ' + job.role).toLowerCase()
    return matchesStage && details.includes(search)
  })

  function countFor(stage) {
    if (stage === 'All') return jobs.length
    return jobs.filter((job) => job.stage === stage).length
  }

  let emptyMessage = 'Add your first application above.'
  if (jobs.length) emptyMessage = 'No matches. Try another filter.'
  if (busy) emptyMessage = 'Loading…'
  return (
    <main>
      <header>
        <strong>
          <b>✓</b> Shortlist
        </strong>
        Placement tracker
      </header>
      <h1>My applications</h1>
      <form onSubmit={addApplication}>
        <label>
          Company
          <input required maxLength={80} name="company" placeholder="Company name" />
        </label>
        <label>
          Role
          <input required maxLength={80} name="role" placeholder="Job title" />
        </label>
        <button disabled={busy}>+ Add application</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <section>
        <nav aria-label="Filter by stage">
          {['All', ...stages].map((stage) => (
            <button
              key={stage}
              aria-pressed={stage === filter}
              onClick={() => setFilter(stage)}
            >
              {stage} · {countFor(stage)}
            </button>
          ))}
        </nav>
        <input
          type="search"
          aria-label="Search applications"
          placeholder="Search company or role"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </section>
      <div className="list">
        {!visible.length && !error && <p>{emptyMessage}</p>}
        {visible.map((job) => (
          <ApplicationRow
            key={job._id}
            job={job}
            busy={busy}
            onStageChange={changeStage}
            onDelete={deleteApplication}
          />
        ))}{' '}
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Tracker />)
