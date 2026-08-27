/// <reference types="vite/client" />

// Injected at build time from company.config.json (see vite.config.ts).
declare const __COMPANY_CONFIG__: {
  companyName: string;
  phone: string;
  address: string;
  city: string;
  footerNote: string;
  devPasswordHash: string | null;
};
