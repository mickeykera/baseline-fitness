import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.baseline.fitness',
  appName: 'Baseline',
  webDir: 'dist',
  backgroundColor: '#f3f0e7',
  android: {
    allowMixedContent: false,
    captureInput: true,
  },
  ios: {
    contentInset: 'always',
    backgroundColor: '#f3f0e7',
  },
}

export default config
