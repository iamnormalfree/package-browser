import type { 
  ParsedPackageCandidate, 
  MortgagePackage 
} from '../utils/types'
import { buildCanonicalKey } from '../utils/KeyBuilder'
import { formatRemarks, formatAdditionalInfo, formatLegalBlock } from '../utils/FieldFormatter'

/**
 * Rule-based parser for extracting mortgage packages from structured text
 * Handles rate sheet style messages without requiring LLM processing
 */
export class RuleBasedParser {
  
  /**
   * Parse text using rule-based extraction for rate sheet style messages
   * @param text - The text to parse
   * @param bankerAlias - The banker/bank alias for attribution
   * @returns Array of parsed package candidates
   */
  public parse(text: string, bankerAlias: string): ParsedPackageCandidate[] {
    const results: ParsedPackageCandidate[] = []

    // Map key => mutable extraction object so we can update across multiple rate rows
    const pkgMap: Record<string, Partial<MortgagePackage>> = {}
    const featureMap: Record<string, string[]> = {}
    const legalMap: Record<string, string[]> = {}

    const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean)

    let currentHeader = ''
    let currentLock: number | undefined
    let currentFeatures: string[] = []

    const pushSection = () => {
      // push all accumulated packages for this header
      Object.entries(pkgMap).forEach(([k, obj]) => {
        const remarksArr = [...(featureMap[k] || []), ...(currentFeatures)]
        if (remarksArr.length) obj.remarks = formatRemarks(remarksArr)

        const legalArr = legalMap[k] || []
        if (legalArr.length) obj.additionalInfo = formatLegalBlock(legalArr)

        const canonicalKey = buildCanonicalKey(obj as MortgagePackage)
        obj.canonicalKey = canonicalKey

        results.push({
          confidence: 0.7,
          extractedData: obj,
          matchedRecords: [],
          rawExtraction: k
        })
      })
      // reset maps for next section
      Object.keys(pkgMap).forEach(k => delete pkgMap[k])
      Object.keys(featureMap).forEach(k => delete featureMap[k])
      Object.keys(legalMap).forEach(k => delete legalMap[k])
    }

    const sectionHeader = (hdr: string, lock: number | undefined) => {
      // before switching header push current section pkgs
      if (currentHeader) pushSection()
      currentHeader = hdr
      currentLock = lock
      currentFeatures = []
    }

    const yearRange = (label: string): number[] | 'thereafter' => {
      if (/thereafter/i.test(label)) return 'thereafter'
      const m = label.match(/^Y(\d+)(?:-(\d+))?$/i)
      if (!m) {
        console.log(`[DEBUG] yearRange failed to match: "${label}"`)
        return []
      }
      const start = parseInt(m[1])
      const end = m[2] ? parseInt(m[2]) : start
      const years: number[] = []
      for (let y = start; y <= end; y++) years.push(y)
      console.log(`[DEBUG] yearRange("${label}") = [${years.join(', ')}]`)
      return years
    }

    for (const rawLine of lines) {
      const line = rawLine.trim()
      
      // headers
      let m = line.match(/^(\d+)\s+years?\s+(.+)$/i)
      if (m) {
        sectionHeader(line, parseInt(m[1]))
        continue
      }
      
      m = line.match(/^Completed.*?\((\d+)\s*years?/i)
      if (m) {
        sectionHeader(line, parseInt(m[1]))
        continue
      }
      
      // features bullets
      if (line.startsWith('-')) {
        currentFeatures.push(line.replace(/^-\s*/, ''))
        continue
      }
      
      // rate lines
      m = line.match(/^(Y\d+(?:-\d+)?|Thereafter):\s*([^()]*)\(([^)]+)\).*$/i)
      if (!m) {
        console.log(`[DEBUG] Rate line did not match: "${line}"`)
        continue
      }
      
      const yearLabel = m[1]
      const rateText = m[2].trim()
      const segments = m[3].split(/\s*\/\s*/)

      console.log(`[DEBUG] Parsed rate line: "${line}"`)
      console.log(`[DEBUG] yearLabel="${yearLabel}", rateText="${rateText}", segments=`, segments)

      const yrs = yearRange(yearLabel)
      const isFloating = /SORA|Board/i.test(rateText)
      const numericMatch = rateText.match(/([\d.]+)%/)
      const numericRate = numericMatch ? parseFloat(numericMatch[1]) : undefined

      console.log(`[DEBUG] yrs=`, yrs, `numericRate=${numericRate}, isFloating=${isFloating}`)

      let lastType: 'Private' | 'HDB' = 'Private'
      for (const seg of segments) {
        const sm = seg.match(/(Pte|Private|HDB)?\s*>\s*([\d.]+)(k|m)?/i)
        if (!sm) continue
        
        let pKeyword = sm[1]
        if (!pKeyword) pKeyword = lastType === 'Private' ? 'HDB' : 'Pte'
        const propType = /hdb/i.test(pKeyword!) ? 'HDB' : 'Private'
        lastType = propType
        const minRaw = parseFloat(sm[2])
        const unit = (sm[3] || 'k').toLowerCase()
        const minLoan = minRaw * (unit === 'm' ? 1_000_000 : 1_000)

        const key = `${currentHeader}|${propType}|${minLoan}`
        if (!pkgMap[key]) {
          pkgMap[key] = {
            bankName: bankerAlias,
            packageName: `${currentHeader} - ${propType} >${minRaw}${unit}`,
            lockInPeriod: currentLock,
            minLoanAmount: minLoan,
            propertyType: [propType]
          }
          featureMap[key] = []
          legalMap[key] = []
        }
        
        // apply rate to years
        const pkg = pkgMap[key]
        const applyRateToYear = (yr: number) => {
          if (isFloating) {
            (pkg as Record<string, unknown>)[`year${yr}InterestType`] = rateText
          } else {
            (pkg as Record<string, unknown>)[`year${yr}Interest`] = numericRate ?? 0
            ;(pkg as Record<string, unknown>)[`year${yr}InterestType`] = 'Fixed'
          }
        }
        
        if (!Array.isArray(yrs)) {
          if (isFloating) {
            (pkg as Record<string, unknown>).thereafterInterestType = rateText
          } else {
            (pkg as Record<string, unknown>).thereafterInterest = numericRate ?? 0
            ;(pkg as Record<string, unknown>).thereafterInterestType = 'Fixed'
          }
        } else {
          yrs.forEach(applyRateToYear)
        }
      }

      // detect legal subsidy / cash rebate lines e.g. "Legal Subsidy: 0.2% of loan / Max $2,000"
      const lm = line.match(/(legal|cash)\s*(subsidy|rebate)?[:\-]?\s*(.+)/i)
      if (lm) {
        const blockText = lm[3]
        // associate with last processed key(s) (all in pkgMap) within current header
        Object.keys(pkgMap).forEach(k => {
          legalMap[k].push(blockText)
        })
        continue
      }

      // detect feature bullets lines starting with keywords (Free Conversion etc.) if not dash-start
      if (/free conversion|waiver|partial payment/i.test(line)) {
        Object.keys(pkgMap).forEach(k => featureMap[k].push(line))
        continue
      }

      // detect BUC section header keyword
      if (/BUC/i.test(line) && currentHeader) {
        // propertyCategory assignment when pushing pkg later handled in pushSection via mutation
        Object.keys(pkgMap).forEach(k => {
          const obj = pkgMap[k]
          obj.propertyCategory = /Pte/i.test(line) ? 'PTE BUC' : 'HDB BUC'
          obj.lockInPeriod = 0
        })
      }
    }
    
    // push remaining section packages
    if (currentHeader) pushSection()

    return results
  }

  /**
   * Check if text appears to be in a format suitable for rule-based parsing
   * @param text - The text to check
   * @returns True if text appears to be a structured rate sheet
   */
  public canParse(text: string): boolean {
    const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean)
    
    // Look for rate sheet patterns
    let hasRatePattern = false
    let hasHeaderPattern = false
    
    for (const line of lines) {
      // Check for rate lines like "Y1-3: 2.30% (Pte >500k / HDB >500k)"
      if (line.match(/^(Y\d+(?:-\d+)?|Thereafter):\s*([^()]*)\(([^)]+)\)/i)) {
        hasRatePattern = true
      }
      
      // Check for headers like "3 years Fixed Flex"
      if (line.match(/^(\d+)\s+years?\s+(.+)$/i) || line.match(/^Completed.*?\((\d+)\s*years?/i)) {
        hasHeaderPattern = true
      }
    }
    
    // Consider it parseable if it has both rate patterns and headers
    return hasRatePattern && hasHeaderPattern
  }

  /**
   * Get confidence score for rule-based parsing
   * @returns Confidence score for rule-based results
   */
  public getConfidence(): number {
    return 0.7
  }
} 