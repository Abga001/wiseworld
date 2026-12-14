// Change the product name here and in server/src/config/index.js (APP_NAME).
export const APP_NAME = 'WiseWorld'
export const SITE_URL = 'https://wiseworld.uk'
export const CONTACT_EMAIL = 'hello@wiseworld.uk'

export const FIELDS = [
  { value: 'computing', label: 'Computing', hint: 'Software, data, cyber, AI' },
  { value: 'engineering', label: 'Engineering', hint: 'Civil, mechanical, electrical, chemical' },
  { value: 'science', label: 'Science', hint: 'Biology, chemistry, physics, maths' },
  { value: 'healthcare', label: 'Healthcare', hint: 'Medicine, nursing, pharmacy, allied health' },
]

export const RIGHT_TO_WORK = [
  { value: 'citizen', label: 'UK or Irish citizen' },
  { value: 'settled', label: 'Settled or pre-settled status' },
  { value: 'graduate_visa', label: 'Graduate visa' },
  { value: 'needs_sponsorship', label: 'I need visa sponsorship' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
]

export const TYPE_LABELS = {
  work_experience: 'Work experience',
  internship: 'Internship',
  placement: 'Placement',
  scheme: 'Graduate scheme',
  job: 'Job',
  apprenticeship: 'Apprenticeship',
  volunteering: 'Volunteering',
}

export const TYPE_LETTERS = {
  work_experience: 'W',
  internship: 'I',
  placement: 'P',
  scheme: 'S',
  job: 'E',
  apprenticeship: 'A',
  volunteering: 'V',
}
