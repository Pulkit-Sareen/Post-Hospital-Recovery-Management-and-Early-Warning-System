const API_BASE = import.meta.env.VITE_API_URL || '/api'

export async function submitCheckIn(payload) {
  const response = await fetch(`${API_BASE}/check-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.detail || 'Failed to submit check-in')
  }

  return response.json()
}

export async function uploadCheckInImage(file, imageType = 'symptom') {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('image_type', imageType)

  const response = await fetch(`${API_BASE}/check-in/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.detail || 'Failed to upload image')
  }

  return response.json()
}

export async function fetchModelFeatures() {
  const response = await fetch(`${API_BASE}/model/features`)
  if (!response.ok) {
    throw new Error('Failed to fetch model features')
  }
  return response.json()
}
