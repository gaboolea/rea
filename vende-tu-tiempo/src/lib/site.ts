export const site = {
  name: "Vende Tu Tiempo",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  ),
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || null,
  legalName: process.env.NEXT_PUBLIC_LEGAL_NAME || null,
};
