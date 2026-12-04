// The administrator may change and delete videos of every organisation (specs/014 FR-013,
// data-model.md): two new log actions.
const OLD = ['create', 'update', 'delete', 'passwordReset']
const NEW = [...OLD, 'videoUpdate', 'videoDelete']

const enumOf = (values) => values.map((v) => `'${v}'`).join(', ')

export async function up(knex) {
  await knex.raw(`ALTER TABLE AdminActionLog MODIFY action ENUM(${enumOf(NEW)}) NOT NULL`)
}

export async function down(knex) {
  const used = await knex('AdminActionLog').whereIn('action', ['videoUpdate', 'videoDelete']).first('id')
  if (used) throw new Error('AdminActionLog has video entries; remove them before rolling back this migration.')
  await knex.raw(`ALTER TABLE AdminActionLog MODIFY action ENUM(${enumOf(OLD)}) NOT NULL`)
}
