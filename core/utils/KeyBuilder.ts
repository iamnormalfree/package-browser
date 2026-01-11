import type { MortgagePackage } from './types'

/**
 * Replace middle characters of bank name with 5 asterisks.
 * Example: "DBS" => "D*****S".
 */
export function maskBankName(bank: string): string {
  if (!bank) return ''
  const trimmed = bank.trim()
  if (trimmed.length <= 2) {
    return trimmed.charAt(0) + '*****' + trimmed.charAt(trimmed.length - 1)
  }
  return trimmed.charAt(0) + '*****' + trimmed.charAt(trimmed.length - 1)
}

/**
 * Normalise a loan amount for the canonical key.
 * Rules:
 * 1. If amount is undefined or <= 0 → default to 100_000.
 * 2. Otherwise, keep the BANK-quoted value – only round to the nearest
 *    thousand to strip incidental ", or .00" noise.
 *    Example: 450_123 → 450_000.
 *
 * Rationale: Banks are sensitive to the exact tier they quote (e.g. 450k vs
 * 500k). We therefore avoid "bucketising" upwards and instead preserve the
 * quoted threshold so that keys like "…|450000" remain faithful.
 */
export function snapToTier(amount: number): number {
  if (!amount || amount <= 0) {
    return 100_000
  }

  // Round to nearest 1,000 for determinism without altering bank intent.
  return Math.round(amount / 1000) * 1000
}

/**
 * Build a deterministic canonical key for a mortgage package.
 * Format: <maskedBank>|<packageName>|<sortedPropertyTypes>|<sortedPurposes>|<tier>
 */
export function buildCanonicalKey(pkg: Partial<MortgagePackage>): string {
  const parts: string[] = []

  // Bank name (masked)
  parts.push(maskBankName(pkg.bankName || ''))

  // Package name
  if (pkg.packageName) {
    parts.push(pkg.packageName.trim())
  }

  // Property types
  if (pkg.propertyType && pkg.propertyType.length > 0) {
    const sorted = [...pkg.propertyType].sort()
    parts.push(sorted.join('+'))
  }

  // Loan / purpose types
  if (pkg.loanType && pkg.loanType.length > 0) {
    const sorted = [...pkg.loanType].sort()
    parts.push(sorted.join('+'))
  }

  // Tier normalisation using minLoanAmount
  if (typeof pkg.minLoanAmount === 'number') {
    parts.push(String(snapToTier(pkg.minLoanAmount)))
  }

  return parts.join('|')
} 