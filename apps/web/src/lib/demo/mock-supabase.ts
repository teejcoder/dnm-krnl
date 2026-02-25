/**
 * Mock Supabase client for demo mode.
 * Implements the chainable query builder API backed by in-memory data.
 */

import { DEMO_TABLES, DEMO_USER_ID } from './data'

// Deep clone the tables so mutations don't affect the original
let tables: Record<string, Record<string, unknown>[]> = {}

function ensureTables() {
  if (Object.keys(tables).length === 0) {
    tables = JSON.parse(JSON.stringify(DEMO_TABLES))
  }
}

// Join config: maps "alias:table(columns)" to a lookup strategy
function resolveJoins(
  row: Record<string, unknown>,
  selectStr: string
): Record<string, unknown> {
  ensureTables()
  const result = { ...row }
  // Match patterns like "org:orgs(*)" or "policy:compliance_policies(title)"
  const joinRegex = /(\w+):(\w+)\(([^)]+)\)/g
  let match
  while ((match = joinRegex.exec(selectStr)) !== null) {
    const [, alias, table, columns] = match
    const joinTable = tables[table] ?? []

    // Determine FK: look for `${alias}_id` or other common patterns
    const fkCandidates = [
      `${alias}_id`,
      `${table.replace(/s$/, '')}_id`,
      // Handle user_profiles join via user_id
      ...(table === 'user_profiles' ? ['user_id', 'id'] : []),
    ]
    let fkField = fkCandidates.find((f) => f in row) ?? `${alias}_id`

    const fkValue = row[fkField]
    if (fkValue === undefined) {
      result[alias] = null
      continue
    }

    const related = joinTable.find((r) => r.id === fkValue)
    if (!related) {
      result[alias] = null
      continue
    }

    if (columns === '*') {
      result[alias] = { ...related }
    } else {
      const cols = columns.split(',').map((c) => c.trim())
      const partial: Record<string, unknown> = {}
      for (const col of cols) {
        partial[col] = related[col]
      }
      result[alias] = partial
    }
  }
  return result
}

// Select specific columns from a row
function selectColumns(
  row: Record<string, unknown>,
  selectStr: string
): Record<string, unknown> {
  if (selectStr === '*') return { ...row }

  // First resolve joins
  const withJoins = resolveJoins(row, selectStr)

  // If it's just "*" with joins, return all base columns + joins
  const baseSelect = selectStr
    .replace(/\w+:\w+\([^)]+\)/g, '')
    .replace(/,\s*,/g, ',')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .trim()
  if (baseSelect === '*' || baseSelect === '') {
    return withJoins
  }

  // Otherwise pick specific columns
  const cols = baseSelect.split(',').map((c) => c.trim()).filter(Boolean)
  // Handle wildcard: if any column is '*', include all base row fields
  if (cols.includes('*')) {
    return withJoins
  }
  const result: Record<string, unknown> = {}
  for (const col of cols) {
    if (col in withJoins) {
      result[col] = withJoins[col]
    }
  }
  // Add join results
  const joinRegex = /(\w+):\w+\([^)]+\)/g
  let match
  while ((match = joinRegex.exec(selectStr)) !== null) {
    result[match[1]] = withJoins[match[1]]
  }
  return result
}

interface QueryState {
  tableName: string
  selectStr: string
  filters: Array<{ type: string; field: string; value: unknown }>
  orderField: string | null
  orderAscending: boolean
  limitCount: number | null
  rangeStart: number | null
  rangeEnd: number | null
  isCount: boolean
  isHead: boolean
  isInsert: boolean
  insertData: Record<string, unknown> | Record<string, unknown>[] | null
  isUpdate: boolean
  updateData: Record<string, unknown> | null
  isUpsert: boolean
  upsertData: Record<string, unknown> | Record<string, unknown>[] | null
}

function createQueryBuilder(tableName: string): Record<string, unknown> {
  ensureTables()

  const state: QueryState = {
    tableName,
    selectStr: '*',
    filters: [],
    orderField: null,
    orderAscending: true,
    limitCount: null,
    rangeStart: null,
    rangeEnd: null,
    isCount: false,
    isHead: false,
    isInsert: false,
    insertData: null,
    isUpdate: false,
    updateData: null,
    isUpsert: false,
    upsertData: null,
  }

  function executeQuery() {
    const tableData = tables[state.tableName] ?? []
    let results = [...tableData]

    // Apply filters
    for (const filter of state.filters) {
      switch (filter.type) {
        case 'eq':
          results = results.filter((r) => r[filter.field] === filter.value)
          break
        case 'in':
          results = results.filter((r) =>
            (filter.value as unknown[]).includes(r[filter.field])
          )
          break
        case 'is':
          results = results.filter((r) => r[filter.field] === filter.value)
          break
        case 'gt':
          results = results.filter(
            (r) => (r[filter.field] as string) > (filter.value as string)
          )
          break
        case 'gte':
          results = results.filter(
            (r) => (r[filter.field] as string) >= (filter.value as string)
          )
          break
        case 'neq':
          results = results.filter((r) => r[filter.field] !== filter.value)
          break
      }
    }

    // Apply order
    if (state.orderField) {
      const field = state.orderField
      const asc = state.orderAscending
      results.sort((a, b) => {
        const aVal = a[field] as string
        const bVal = b[field] as string
        if (aVal < bVal) return asc ? -1 : 1
        if (aVal > bVal) return asc ? 1 : -1
        return 0
      })
    }

    // Apply range
    if (state.rangeStart !== null && state.rangeEnd !== null) {
      results = results.slice(state.rangeStart, state.rangeEnd + 1)
    }

    // Apply limit
    if (state.limitCount !== null) {
      results = results.slice(0, state.limitCount)
    }

    // Apply select/joins to each row
    results = results.map((row) => selectColumns(row, state.selectStr))

    return results
  }

  const builder: Record<string, unknown> = {
    select(columns: string, opts?: { count?: string; head?: boolean }) {
      state.selectStr = columns
      if (opts?.count === 'exact') state.isCount = true
      if (opts?.head) state.isHead = true
      return builder
    },

    insert(data: Record<string, unknown> | Record<string, unknown>[]) {
      state.isInsert = true
      state.insertData = data
      // Actually insert into our mock store
      const rows = Array.isArray(data) ? data : [data]
      for (const row of rows) {
        const newRow = {
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          ...row,
        }
        if (!tables[state.tableName]) tables[state.tableName] = []
        tables[state.tableName].push(newRow)
      }
      return builder
    },

    update(data: Record<string, unknown>) {
      state.isUpdate = true
      state.updateData = data
      return builder
    },

    upsert(
      data: Record<string, unknown> | Record<string, unknown>[],
      _opts?: { onConflict?: string }
    ) {
      state.isUpsert = true
      state.upsertData = data
      const rows = Array.isArray(data) ? data : [data]
      for (const row of rows) {
        if (!tables[state.tableName]) tables[state.tableName] = []
        // Simple upsert: just push
        tables[state.tableName].push({
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          ...row,
        })
      }
      return builder
    },

    eq(field: string, value: unknown) {
      state.filters.push({ type: 'eq', field, value })
      return builder
    },

    neq(field: string, value: unknown) {
      state.filters.push({ type: 'neq', field, value })
      return builder
    },

    in(field: string, values: unknown[]) {
      state.filters.push({ type: 'in', field, value: values })
      return builder
    },

    is(field: string, value: unknown) {
      state.filters.push({ type: 'is', field, value })
      return builder
    },

    gt(field: string, value: unknown) {
      state.filters.push({ type: 'gt', field, value })
      return builder
    },

    gte(field: string, value: unknown) {
      state.filters.push({ type: 'gte', field, value })
      return builder
    },

    order(field: string, opts?: { ascending?: boolean }) {
      state.orderField = field
      state.orderAscending = opts?.ascending ?? true
      return builder
    },

    limit(count: number) {
      state.limitCount = count
      return builder
    },

    range(start: number, end: number) {
      state.rangeStart = start
      state.rangeEnd = end
      return builder
    },

    single() {
      if (state.isInsert || state.isUpsert) {
        // Return the last inserted row
        const tableData = tables[state.tableName] ?? []
        const lastRow = tableData[tableData.length - 1]
        return Promise.resolve({
          data: lastRow ? selectColumns(lastRow, state.selectStr) : null,
          error: null,
        })
      }
      if (state.isUpdate && state.updateData) {
        // Apply update to matching rows
        const tableData = tables[state.tableName] ?? []
        for (let i = 0; i < tableData.length; i++) {
          const row = tableData[i]
          const matches = state.filters.every((f) => {
            if (f.type === 'eq') return row[f.field] === f.value
            return true
          })
          if (matches) {
            tableData[i] = { ...row, ...state.updateData }
            return Promise.resolve({
              data: selectColumns(tableData[i], state.selectStr),
              error: null,
            })
          }
        }
        return Promise.resolve({ data: null, error: null })
      }
      const results = executeQuery()
      return Promise.resolve({
        data: results[0] ?? null,
        error: null,
      })
    },

    maybeSingle() {
      const results = executeQuery()
      return Promise.resolve({
        data: results[0] ?? null,
        error: null,
      })
    },

    // Terminal: when awaited directly (returns array)
    then(
      resolve: (value: { data: unknown; error: null; count?: number }) => void,
      reject?: (reason: unknown) => void
    ) {
      try {
        if (state.isUpdate && state.updateData) {
          // Apply update to matching rows
          const tableData = tables[state.tableName] ?? []
          for (let i = 0; i < tableData.length; i++) {
            const row = tableData[i]
            const matches = state.filters.every((f) => {
              if (f.type === 'eq') return row[f.field] === f.value
              if (f.type === 'in')
                return (f.value as unknown[]).includes(row[f.field])
              return true
            })
            if (matches) {
              tableData[i] = { ...row, ...state.updateData }
            }
          }
          resolve({ data: null, error: null })
          return
        }

        if (state.isHead && state.isCount) {
          const tableData = tables[state.tableName] ?? []
          let results = [...tableData]
          for (const filter of state.filters) {
            if (filter.type === 'eq') {
              results = results.filter((r) => r[filter.field] === filter.value)
            } else if (filter.type === 'is') {
              results = results.filter((r) => r[filter.field] === filter.value)
            }
          }
          resolve({ data: null, error: null, count: results.length })
          return
        }

        const results = executeQuery()
        resolve({ data: results, error: null })
      } catch (err) {
        if (reject) reject(err)
      }
    },
  }

  return builder
}

export function createMockSupabaseClient() {
  ensureTables()

  return {
    auth: {
      getUser() {
        return Promise.resolve({
          data: {
            user: {
              id: DEMO_USER_ID,
              email: 'demo@driftmon.dev',
              app_metadata: {},
              user_metadata: {},
              aud: 'authenticated',
              created_at: new Date().toISOString(),
            },
          },
          error: null,
        })
      },
      signInWithPassword(_creds: { email: string; password: string }) {
        return Promise.resolve({
          data: {
            user: {
              id: DEMO_USER_ID,
              email: 'demo@driftmon.dev',
            },
            session: { access_token: 'demo-token' },
          },
          error: null,
        })
      },
      signUp(_creds: { email: string; password: string }) {
        return Promise.resolve({
          data: {
            user: { id: DEMO_USER_ID, email: _creds.email },
            session: { access_token: 'demo-token' },
          },
          error: null,
        })
      },
      signOut() {
        return Promise.resolve({ error: null })
      },
    },

    from(tableName: string) {
      return createQueryBuilder(tableName)
    },

    rpc(funcName: string, _params?: Record<string, unknown>) {
      // Return sensible defaults for known RPCs
      switch (funcName) {
        case 'create_org':
          return Promise.resolve({ data: DEMO_TABLES.orgs[0].id, error: null })
        case 'switch_active_org':
          return Promise.resolve({ data: null, error: null })
        case 'create_org_invite':
          return Promise.resolve({ data: 'demo-invite-id', error: null })
        case 'accept_org_invite':
          return Promise.resolve({ data: DEMO_TABLES.orgs[0].id, error: null })
        case 'remove_org_member':
          return Promise.resolve({ data: null, error: null })
        case 'change_member_role':
          return Promise.resolve({ data: null, error: null })
        case 'insert_audit_log':
          return Promise.resolve({ data: 'demo-audit-id', error: null })
        case 'insert_usage_event':
          return Promise.resolve({ data: 'demo-usage-id', error: null })
        default:
          return Promise.resolve({ data: null, error: null })
      }
    },
  }
}
