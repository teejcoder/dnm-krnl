import type { FindingSeverity } from '../types'

interface DriftResult {
  hasDrift: boolean
  severity: FindingSeverity
  message: string
}

/**
 * Deterministic drift simulation.
 * Uses a hash of source_value + day bucket to produce consistent results.
 * ~40% chance of drift per run, with severity distribution:
 *   60% low, 30% med, 10% high
 */
export function simulateDrift(
  sourceValue: string,
  runDate: Date = new Date()
): DriftResult {
  // Create a day bucket (YYYY-MM-DD)
  const dayBucket = runDate.toISOString().split('T')[0]
  const input = `${sourceValue}:${dayBucket}`

  // Simple deterministic hash
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i)
    hash = ((hash << 5) - hash + char) | 0
  }
  hash = Math.abs(hash)

  // ~40% chance of drift
  const hasDrift = hash % 100 < 40

  if (!hasDrift) {
    return { hasDrift: false, severity: 'low', message: 'No drift detected' }
  }

  // Determine severity
  const severityRoll = (hash >> 8) % 100
  let severity: FindingSeverity
  let message: string

  if (severityRoll < 60) {
    severity = 'low'
    message = `Minor configuration drift detected in source "${sourceValue.slice(0, 50)}". Default values have changed.`
  } else if (severityRoll < 90) {
    severity = 'med'
    message = `Moderate compliance drift detected in source "${sourceValue.slice(0, 50)}". Policy parameters no longer match baseline.`
  } else {
    severity = 'high'
    message = `Critical compliance drift detected in source "${sourceValue.slice(0, 50)}". Immediate review required — security controls may be degraded.`
  }

  return { hasDrift, severity, message }
}
