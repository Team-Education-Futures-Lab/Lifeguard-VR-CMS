/**
 * The result of a question moment (specs/017 FR-013, FR-029, research R12): per answer the number of
 * votes and a whole percentage of the votes cast. The largest-remainder method makes the percentages
 * add up to exactly 100. Without votes there is no result (null): "Niemand heeft gestemd".
 */
export function computeResults(answers, votes) {
  const counts = new Map(answers.map((answer) => [answer.id, 0]))
  for (const answerId of votes.values()) {
    if (counts.has(answerId)) counts.set(answerId, counts.get(answerId) + 1)
  }
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0)
  if (total === 0) return null

  const rows = answers.map((answer, order) => {
    const exact = (counts.get(answer.id) * 100) / total
    return { answerId: answer.id, count: counts.get(answer.id), percent: Math.floor(exact), remainder: exact % 1, order }
  })
  let left = 100 - rows.reduce((sum, row) => sum + row.percent, 0)
  const byRemainder = [...rows].sort((x, y) => y.remainder - x.remainder || x.order - y.order)
  for (const row of byRemainder) {
    if (left === 0) break
    row.percent += 1
    left -= 1
  }
  return rows.map(({ answerId, count, percent }) => ({ answerId, count, percent }))
}

/**
 * Percentage of the votes on a correct answer (several correct answers count together), or null
 * when nobody voted or no answer is correct ("–" or "geen goed antwoord" in the summary).
 */
export function percentCorrect(answers, votes) {
  const correct = new Set(answers.filter((answer) => answer.isCorrect).map((answer) => answer.id))
  if (votes.size === 0 || correct.size === 0) return null
  let hits = 0
  for (const answerId of votes.values()) if (correct.has(answerId)) hits += 1
  return Math.round((hits * 100) / votes.size)
}
