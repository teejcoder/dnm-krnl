import { describe, it, expect, vi } from 'vitest'
import { featureService } from '../server/feature'
import { LimitExceededError } from '../types'

// Mock Supabase client
function mockSupabase(responses: Record<string, unknown>) {
  const mockQuery = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(),
    single: vi.fn(),
  }

  // Track which table is being queried
  let currentTable = ''

  return {
    from: vi.fn((table: string) => {
      currentTable = table
      const tableResponse = responses[table]

      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue(
                tableResponse !== undefined
                  ? { data: tableResponse, error: null }
                  : { data: null, error: null }
              ),
            }),
            in: vi.fn().mockReturnValue({
              order: vi.fn().mockReturnValue({
                limit: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue(
                    tableResponse !== undefined
                      ? { data: tableResponse, error: null }
                      : { data: null, error: null }
                  ),
                }),
              }),
            }),
          }),
        }),
      }
    }),
  } as unknown as Parameters<typeof featureService.resolveEntitlement>[0]
}

describe('featureService.resolveEntitlement', () => {
  it('returns user override when present (highest priority)', async () => {
    const supabase = mockSupabase({
      feature_overrides_user: { value_limit: 999, enabled: true },
    })

    const result = await featureService.resolveEntitlement(
      supabase,
      'org-1',
      'user-1',
      'max_policies'
    )

    expect(result).toEqual({ enabled: true, limit: 999 })
  })

  it('returns org override when no user override', async () => {
    const supabase = mockSupabase({
      feature_overrides_org: { value_limit: 50, enabled: true },
    })

    const result = await featureService.resolveEntitlement(
      supabase,
      'org-1',
      'user-1',
      'max_policies'
    )

    expect(result).toEqual({ enabled: true, limit: 50 })
  })

  it('returns plan entitlement as fallback', async () => {
    // Need a more specific mock for the plan fallback path
    const calls: string[] = []
    const supabase = {
      from: vi.fn((table: string) => {
        calls.push(table)

        if (table === 'feature_overrides_user') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
                }),
              }),
            }),
          }
        }
        if (table === 'feature_overrides_org') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
                }),
              }),
            }),
          }
        }
        if (table === 'billing_subscriptions') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                in: vi.fn().mockReturnValue({
                  order: vi.fn().mockReturnValue({
                    limit: vi.fn().mockReturnValue({
                      maybeSingle: vi.fn().mockResolvedValue({
                        data: { plan_key: 'free' },
                        error: null,
                      }),
                    }),
                  }),
                }),
              }),
            }),
          }
        }
        if (table === 'plan_entitlements') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: { value_limit: 3, enabled: true },
                    error: null,
                  }),
                }),
              }),
            }),
          }
        }
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
              }),
            }),
          }),
        }
      }),
    } as unknown as Parameters<typeof featureService.resolveEntitlement>[0]

    const result = await featureService.resolveEntitlement(
      supabase,
      'org-1',
      'user-1',
      'max_policies'
    )

    expect(result).toEqual({ enabled: true, limit: 3 })
  })
})

describe('featureService.checkLimit', () => {
  it('throws LimitExceededError when at limit', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { value_limit: 3, enabled: true },
                error: null,
              }),
            }),
          }),
        }),
      })),
    } as unknown as Parameters<typeof featureService.checkLimit>[0]

    await expect(
      featureService.checkLimit(supabase, 'org-1', 'user-1', 'max_policies', 3)
    ).rejects.toThrow(LimitExceededError)
  })

  it('does not throw when under limit', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { value_limit: 3, enabled: true },
                error: null,
              }),
            }),
          }),
        }),
      })),
    } as unknown as Parameters<typeof featureService.checkLimit>[0]

    await expect(
      featureService.checkLimit(supabase, 'org-1', 'user-1', 'max_policies', 2)
    ).resolves.not.toThrow()
  })

  it('throws when feature is disabled', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { value_limit: null, enabled: false },
                error: null,
              }),
            }),
          }),
        }),
      })),
    } as unknown as Parameters<typeof featureService.checkLimit>[0]

    await expect(
      featureService.checkLimit(supabase, 'org-1', 'user-1', 'max_policies', 0)
    ).rejects.toThrow(LimitExceededError)
  })
})
