import path from 'path'

export const TEST_USER = {
  email: 'e2e@driftmon.test',
  password: 'Test1234!',
  name: 'E2E Tester',
}

// Absolute path — used when saving/loading auth state from Node.js context
export const AUTH_STATE_PATH = path.join(__dirname, '.auth/user.json')

// Relative path from apps/web/ — used in test.use({ storageState })
export const AUTH_STATE_REL = 'e2e/.auth/user.json'
