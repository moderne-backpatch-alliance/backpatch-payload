import { describe, expect, it } from 'vitest'

import type { Collection } from '../../collections/config/types.js'
import type { PayloadRequest } from '../../types/index.js'

import { refreshOperation } from './refresh.js'

const authCollection = (slug: string): Collection =>
  ({
    config: {
      slug,
      auth: { depth: 0, tokenExpiration: 7200, useSessions: false },
      fields: [],
      hooks: { refresh: [] },
    },
  }) as unknown as Collection

const refreshAs = (tokenCollection: string, collection: Collection) => {
  const doc = { id: 'abc', collection: collection.config.slug, email: 'user@example.com' }
  const req = {
    context: {},
    payload: {
      config: { routes: { graphQL: '/api/graphql' } },
      db: { findOne: () => Promise.resolve({ ...doc }) },
      findByID: () => Promise.resolve({ ...doc }),
      secret: 'test-secret',
    },
    t: (key: string) => key,
    url: 'http://localhost:3000/api/refresh-token',
    user: { id: 'abc', collection: tokenCollection, email: 'user@example.com' },
  } as unknown as PayloadRequest

  return refreshOperation({ collection, req })
}

describe('refreshOperation', () => {
  it('refreshes a token through the collection the user authenticated with', async () => {
    const result = await refreshAs('users', authCollection('users'))

    expect(result.refreshedToken).toBeTypeOf('string')
  })

  it('rejects a token refreshed through a different auth collection', async () => {
    await expect(refreshAs('users', authCollection('public-users'))).rejects.toMatchObject({
      status: 403,
    })
  })
})
