// The list of tasks in the side panel (specs/027 US1, research R1): it shows the tasks a block had
// when it was opened. A task is solved when the completeness check no longer reports its id.

/** The lines of the list, always the same ones in the same order: [{ id, msg, done }]. */
export function taskRows(tasks, issues) {
  const now = new Map(issues.map((issue) => [issue.id, issue.msg]))
  return tasks.map(({ id, msg }) => ({ id, msg: now.get(id) ?? msg, done: !now.has(id) }))
}

/** The id of a task (`<code>:<block>:<answer>`) with the new keys after a save. */
export const renameTaskId = (id, changes) => id.split(':').map((part) => changes[part] ?? part).join(':')
