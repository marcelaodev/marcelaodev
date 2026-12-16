const env = import.meta.env;

export const siteConfig = {
  brand: 'Marcelão Dev',
  domain: 'marcelao.dev',
  url: (env.VITE_SITE_URL || 'https://marcelao.dev').replace(/\/$/, ''),
  email: env.VITE_CONTACT_EMAIL || 'marcelobcortes@gmail.com',
  formEndpoint: env.VITE_FORM_ENDPOINT || '',
  foundingSlots: Number(env.VITE_FOUNDING_SLOTS || 3),
  socials: [
    { label: 'YouTube', url: 'https://www.youtube.com/@marcelao_dev' },
    { label: 'Substack', url: 'https://marcelaodev.substack.com/' },
    { label: 'TikTok', url: 'https://www.tiktok.com/@marcelao_dev' },
    { label: 'Instagram', url: 'https://www.instagram.com/marcelao_dev' },
    { label: 'Twitch', url: 'https://www.twitch.tv/marcelao_dev' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/marcelobcortes/' },
    { label: 'GitHub', url: 'https://github.com/marcelaodev' },
    { label: 'Discord', url: 'https://discord.gg/RJ9rdnnhqb' },
    { label: 'WhatsApp', url: 'https://chat.whatsapp.com/Ege14EtHEsF9AMMprSQBhN' },
  ],
} as const;
