/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LEMON_CHECKOUT_MONTHLY?: string
  readonly VITE_LEMON_CHECKOUT_ANNUAL?: string
  readonly VITE_LICENSE_API?: string
  readonly VITE_AI_PROXY_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
