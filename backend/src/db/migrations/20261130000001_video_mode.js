// Video.videoMode (specs/012 data-model.md, research R4): '360' or 'flat', decided by the server
// when the upload is verified and never changed afterwards (FR-004). Every existing video, also a
// soft deleted one, was accepted as a 360° video, so the default makes them '360' (FR-005). The type
// of a course or version is not stored: it follows from the videos in its steps.
export async function up(knex) {
  await knex.schema.alterTable('Video', (table) => {
    table.enu('videoMode', ['360', 'flat']).notNullable().defaultTo('360')
  })
}

export async function down(knex) {
  await knex.schema.alterTable('Video', (table) => {
    table.dropColumn('videoMode')
  })
}
