import { createContext, useContext } from 'react';
import type { Organization } from '../services/types';

export const OrgContext = createContext<Organization | null>(null);

export function useOrg(): Organization {
  const org = useContext(OrgContext);
  if (!org) throw new Error('useOrg must be used inside the organisation shell');
  return org;
}
