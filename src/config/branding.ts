export const brandingConfig = {
  productBrandName: 'BuildIQ',
  consumerByline: 'by Blackmon Creations',
  poweredByLabel: 'Powered by BuildIQ',
  consumerTagline: 'Plan an LS build before you buy parts.',
  demoClientName: 'Client Brand Name',
  demoClientTagline: 'Find the right turbo and fuel system for your power goal',
  /** Consumer site ships with demo mode off. Shop pages use their own config. */
  demoMode: false,
  demoClientLogoLabel: 'Client Logo',
  demoCatalogLabel: 'Client Product Catalog',
  consumerCatalogLabel: 'Example catalog',
  demoInHouseLabel: 'Client In-House Product',
  demoHelperText: 'White-label preview: client branding and product catalog are configurable.',
  affiliateDisclosure:
    'Part links on this page use placeholder affiliate IDs. BuildIQ is not enrolled in those programs in this build, so the links do not pay a commission yet. A disclosure will stay on the page when real IDs are added.',
  /** Canonical and Open Graph origin. Paths are appended per page. */
  canonicalBase: 'https://buildiq.blackmoncreations.com',
} as const;

export function getClientBrandName() {
  return brandingConfig.demoMode ? brandingConfig.demoClientName : brandingConfig.productBrandName;
}

export function getClientTagline() {
  return brandingConfig.demoMode ? brandingConfig.demoClientTagline : brandingConfig.consumerTagline;
}
