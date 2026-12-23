// The three availabilities of a course in one place: name, colour and icon (specs/020 FR-014,
// FR-020). The editor uses them now; the cards of the libraries can use the same later.
import privateIcon from '../assets/availability/private.svg'
import selectiveIcon from '../assets/availability/selective.svg'
import publicIcon from '../assets/availability/public.svg'

/** By `visibility`. White text on `color` has a contrast of at least 8.8:1. */
export const AVAILABILITY_STATUS = {
  private: { label: 'Privé', color: '#3f434a', icon: privateIcon },
  selective: { label: 'Selectief', color: '#1e4570', icon: selectiveIcon },
  public: { label: 'Publiek', color: '#24533a', icon: publicIcon },
}

/** The status of this visibility; an unknown one counts as private. */
export const availabilityStatus = (visibility) => AVAILABILITY_STATUS[visibility] ?? AVAILABILITY_STATUS.private
