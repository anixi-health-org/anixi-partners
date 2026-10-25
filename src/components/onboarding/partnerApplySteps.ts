export const PARTNER_APPLY_STEPS = [
  {
    id: 'organisation',
    label: 'Organisation profile',
    shortLabel: 'Organisation',
    description: 'Legal entity and registration details',
  },
  {
    id: 'location',
    label: 'Location & contact',
    shortLabel: 'Contact',
    description: 'Where you operate and who we reach',
  },
  {
    id: 'programmes',
    label: 'Programmes & submit',
    shortLabel: 'Submit',
    description: 'Interests and final review',
  },
] as const;

export const PARTNER_APPLY_STEP_COUNT = PARTNER_APPLY_STEPS.length;
