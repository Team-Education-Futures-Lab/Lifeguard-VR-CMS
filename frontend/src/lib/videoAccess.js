// Which organisations lose a course they use when its availability changes (specs/026 FR-054). Using a
// course is having taken it over; a copy is a course of its own. For a video the server decides whether
// there is something to ask (specs/026 research R3).

/** The organisations (besides the owner) that can see a course with this availability. */
function audience(value, allOrganisationIds) {
  if (value.visibility === 'public') return new Set(allOrganisationIds)
  if (value.visibility === 'selective') return new Set(value.accessOrganisationIds ?? [])
  return new Set()
}

/** How many of `receivers` see the course now, and no longer with `next`. */
export function countLosingReceivers(receivers, current, next, allOrganisationIds) {
  const before = audience(current, allOrganisationIds)
  const after = audience(next, allOrganisationIds)
  return receivers.filter(({ id }) => before.has(id) && !after.has(id)).length
}
