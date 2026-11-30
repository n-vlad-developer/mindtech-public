/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Restaurant backend origin, e.g. https://api.mindtech.kz (see .env.* files). */
  readonly VITE_API_ORIGIN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
