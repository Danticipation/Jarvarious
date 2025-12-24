/**
 * System Mode Module
 * Manages system operational mode (live, test, etc.)
 */

let currentSystemMode: 'live' | 'test' | 'dev' = 'live';

export function getSystemMode(): string {
  return process.env.SYSTEM_MODE || currentSystemMode;
}

export function setSystemMode(mode: 'live' | 'test' | 'dev'): void {
  currentSystemMode = mode;
  console.log(`[SystemMode] Mode changed to: ${mode}`);
}
