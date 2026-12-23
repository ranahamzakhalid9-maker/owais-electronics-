import type { Backend } from './types'

export const isDemo = !import.meta.env.VITE_FIREBASE_PROJECT_ID
/** Resolves to Firebase when keys are set, otherwise to the in-browser demo. */
export const backend: Promise<Backend> = isDemo
  ? import('./backend.demo').then((m) => m.demo)
  : import('./backend.firebase').then((m) => m.firebase)
