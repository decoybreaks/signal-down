// Everything you are likely to change about the site lives here.
// Leave an href empty ("") to hide that link until the account exists.

export const site = {
  name: "Signal Down",
  artist: "Decoy",
  tagline: "A monthly mix series of drum and bass classics",
  description:
    "Signal Down is a monthly mix series by Decoy, digging through the drum and bass classics: jungle, techstep, liquid and the rollers that built the sound.",

  // Full public address of the site, no trailing slash. The deploy workflow
  // sets SITE_URL automatically from your GitHub Pages settings.
  url: (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),

  language: "en",
  email: "", // e.g. "hello@your-domain.com" (Cloudflare Email Routing)
  bookingEmail: "", // e.g. "bookings@your-domain.com"

  // Square cover for podcast apps, 1400 to 3000 px. Put it in public/ or on R2.
  podcastCover: "/cover.svg",

  // Shown on the Links and Subscribe pages.
  links: {
    mixcloud: "",
    instagram: "",
    facebook: "",
    youtube: "",
    tiktok: "",
    newsletter: "",
    applePodcasts: "",
    spotify: "",
  },
};

export const linkLabels: Record<keyof typeof site.links, string> = {
  mixcloud: "Mixcloud",
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
  tiktok: "TikTok",
  newsletter: "Newsletter",
  applePodcasts: "Apple Podcasts",
  spotify: "Spotify",
};
