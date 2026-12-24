export async function request(path = '', method = 'GET', body) {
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

