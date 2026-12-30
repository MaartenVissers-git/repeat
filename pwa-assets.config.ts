import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Generates the app icons (incl. the iPhone home-screen icon) from public/icon.svg:  pnpm icons
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    apple: { sizes: [180], padding: 0, resizeOptions: { background: '#2F6F62' } },
    maskable: { sizes: [512], padding: 0, resizeOptions: { background: '#2F6F62' } },
    transparent: { sizes: [64, 192, 512], padding: 0 },
  },
  images: ['public/icon.svg'],
})
