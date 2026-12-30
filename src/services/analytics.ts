/**
 * Seam for usage analytics. Does nothing on purpose: this is a personal app for now.
 * If it is ever shared, plug in a privacy-friendly provider here, behind consent.
 */
export function track(_event: string, _props?: Record<string, string | number | boolean>): void {}
