import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.baseline.fitness',
  appName: 'Baseline',
  webDir: 'dist',
  backgroundColor: '#ffffff',
  android: {
    allowMixedContent: false,
    captureInput: true,
  },
  ios: {
    contentInset: 'always',
    backgroundColor: '#ffffff',
  },
}

export default config
