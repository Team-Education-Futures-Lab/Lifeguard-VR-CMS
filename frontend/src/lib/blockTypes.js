// The name, icon and colour of each block type, the same everywhere in the course editor
// (specs/022 FR-001, FR-019, research R2). The colours follow the house style, as on the canvas.
import { nodeLabel } from './course'

export const BLOCK_TYPES = {
  video: { label: 'Videoblok', newLabel: 'Nieuw videoblok', icon: 'film', color: 'var(--brand)', ink: 'var(--brand-ink)' },
  question: { label: 'Vraagblok', newLabel: 'Nieuw vraagblok', icon: 'question', color: 'var(--brand-2)', ink: 'var(--brand-2-ink)' },
}

/** The full name of a block with its type, for screen readers and lists: "Videoblok: Zwembad". */
export const blockName = (node, stepVideos) => `${BLOCK_TYPES[node.type].label}: ${nodeLabel(node, stepVideos)}`
