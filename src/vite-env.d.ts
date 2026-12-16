/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CONTACT_EMAIL?: string;
  readonly VITE_SITE_URL?: string;
  readonly VITE_FORM_ENDPOINT?: string;
  readonly VITE_X_URL?: string;
  readonly VITE_YOUTUBE_URL?: string;
  readonly VITE_GITHUB_URL?: string;
  readonly VITE_FOUNDING_SLOTS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
