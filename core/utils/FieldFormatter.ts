/**
 * FieldFormatter utilities for turning parsed subsidy, remarks and info data structures
 * into markdown-ready rich-text strings expected by Airtable / UI.
 */

/**
 * Helper to turn an array of lines into markdown bullet list.
 */
function bullets(lines: string[]): string {
  return lines
    .filter(Boolean)
    .map(l => l.trim())
    .map(l => (l.startsWith('-') ? l : `- ${l}`))
    .join('\n')
}

/**
 * Format legal subsidy / cash rebate blocks.
 *
 * Accepted inputs:
 * 1. string – multiple lines separated by \n or / .
 * 2. string[] – array of raw items.
 * 3. Array<{ pct: number; cap?: number }> – structured tiers.
 */
export function formatLegalBlock(
  input: string | string[] | Array<{ pct: number; cap?: number }>
): string {
  if (Array.isArray(input)) {
    if (typeof input[0] === 'string') {
      return bullets(input as string[])
    }
    // structured tiers
    const tierLines = (input as Array<{ pct: number; cap?: number }>).map(t => {
      const pct = `${t.pct}%`
      const cap = t.cap ? ` (cap $${t.cap.toLocaleString()})` : ''
      return `${pct}${cap}`
    })
    return bullets(tierLines)
  }

  // string path
  if (typeof input === 'string') {
    // split by newline or / delimiters
    const parts = input.split(/\n|\//).map(p => p.trim()).filter(Boolean)
    return bullets(parts)
  }

  return ''
}

/**
 * Format remarks array or string into markdown bullets.
 */
export function formatRemarks(input: string | string[]): string {
  if (Array.isArray(input)) return bullets(input)
  return bullets(input.split(/\n|;|\|/))
}

/**
 * Format additional info blocks (usually free-form notes) to bullets as well.
 */
export function formatAdditionalInfo(input: string | string[]): string {
  if (Array.isArray(input)) return bullets(input)
  return bullets(input.split(/\n|;|\|/))
} 