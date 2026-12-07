import { createContext, useContext } from 'react';

// Data from GET /api/site (settings, editorial board, journals, totals), loaded once by Layout.
export const SiteContext = createContext(null);
export const useSite = () => useContext(SiteContext);
