import { describe, expect, it } from 'vitest'

import type { SanitizedCollectionConfig } from '../../collections/config/types.js'
import type { FlattenedField } from '../../fields/config/types.js'
import type { PayloadRequest } from '../../types/index.js'

import { validateSearchParam } from './validateSearchParams.js'

const fields = [
  { name: 'title', type: 'text' },
  { name: 'hiddenSecret', type: 'text', hidden: true },
] as FlattenedField[]

const req = {
  locale: 'en',
  payload: { collections: {}, config: { localization: false }, db: { defaultIDType: 'text' } },
} as unknown as PayloadRequest

async function validate(path: string, polymorphicJoin: boolean): Promise<{ path: string }[]> {
  const errors: { path: string }[] = []
  await validateSearchParam({
    collectionConfig: { slug: 'posts' } as SanitizedCollectionConfig,
    constraint: { equals: 'secret' },
    errors,
    fields,
    operator: 'equals',
    overrideAccess: false,
    path,
    policies: { collections: {}, globals: {} },
    polymorphicJoin,
    req,
    val: 'secret',
  })
  return errors
}

describe('validateSearchParam', () => {
  it('rejects a hidden field in a polymorphic join where', async () => {
    expect(await validate('hiddenSecret', true)).toEqual([{ path: 'hiddenSecret' }])
  })

  it('rejects a hidden field outside a polymorphic join', async () => {
    expect(await validate('hiddenSecret', false)).toEqual([{ path: 'hiddenSecret' }])
  })

  it('allows a field unknown to the joined collection in a polymorphic join where', async () => {
    expect(await validate('fieldOfAnotherCollection', true)).toEqual([])
  })
})
