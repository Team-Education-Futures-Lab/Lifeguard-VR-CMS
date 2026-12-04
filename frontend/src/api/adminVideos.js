import { api } from './client'

// Video overview of the administrator (specs/014 contracts/api.md).

/** `{ videos, deletedHeldVideos, storage }`. */
export function listAdminVideos() {
  return api('/api/admin/videos')
}

/** One video with `courses`. */
export function getAdminVideo(id) {
  return api(`/api/admin/videos/${id}`)
}

/** Changes name, description and/or availability, with the same rules as the owner. */
export function updateAdminVideo(id, changes) {
  return api(`/api/admin/videos/${id}`, { method: 'PATCH', body: changes })
}

export function deleteAdminVideo(id) {
  return api(`/api/admin/videos/${id}`, { method: 'DELETE' })
}

/** The active organisations ({ id, name, … }), for "Selectief beschikbaar". */
export async function listActiveOrganisations() {
  const data = await api('/api/admin/organisations')
  return data.organisations
}
