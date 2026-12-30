import appConfig from '../config/app.json'
import { env } from '../config/env'
import type { Progress } from '../domain/progress'
import { readLog } from './logger'

/** Text for "Kopieer debug-info": what's needed to understand a problem, no personal data. */
export function debugInfo(progress: Progress, settings: unknown): string {
  const standalone = window.matchMedia('(display-mode: standalone)').matches
  const lines = [
    `${appConfig.name} ${env.appVersion} (${env.mode}, build ${env.buildTime})`,
    `URL: ${location.origin}${location.pathname}${location.hash}`,
    `Browser: ${navigator.userAgent}`,
    `Installed as app: ${standalone ? 'yes' : 'no'}; screen ${window.innerWidth}x${window.innerHeight}`,
    `Service worker: ${'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'active' : 'none'}`,
    `Progress: ${Object.keys(progress.cards).length} cards, ${Object.keys(progress.days).length} days`,
    `Settings: ${JSON.stringify(settings)}`,
    '',
    'Last log entries:',
    ...readLog()
      .slice(-25)
      .map((e) => `${e.at} ${e.level.toUpperCase()} [${e.where}] ${e.message}`),
  ]
  return lines.join('\n')
}

/** Runs a startup step with a time limit, so a hang names the step instead of spinning forever. */
export function withDeadline<T>(step: string, promise: Promise<T>, ms = 10_000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new StepTimeoutError(step, ms)), ms)
    promise.then(
      (v) => {
        clearTimeout(timer)
        resolve(v)
      },
      (e: unknown) => {
        clearTimeout(timer)
        reject(e instanceof Error ? e : new Error(String(e)))
      },
    )
  })
}

export class StepTimeoutError extends Error {
  readonly step: string
  constructor(step: string, ms: number) {
    super(`Step "${step}" did not finish within ${ms / 1000}s`)
    this.step = step
  }
}
