import { describe, expect, it } from 'vitest'

import type { CollectionSlug } from '../../../index.js'
import type { JsonObject, Payload, PayloadRequest } from '../../../types/index.js'
import type { SanitizedCollectionConfig } from '../../config/types.js'

import type { SharedUpdateDocumentArgs } from './update.js'

import { updateDocument } from './update.js'

const collectionConfig = {
  slug: 'users',
  auth: {},
  fields: [
    { name: 'email', type: 'text' },
    { name: 'password', type: 'text', access: { update: () => false } },
  ],
  hooks: {},
  upload: { disableLocalStorage: true },
  versions: false,
} as unknown as SanitizedCollectionConfig

const updatePassword = async ({ overrideAccess }: { overrideAccess: boolean }) => {
  const writes: JsonObject[] = []
  const config = { blocks: [], defaultDepth: 0, localization: false, maxDepth: 10 }
  const payload = {
    blocks: {},
    collections: {},
    config,
    db: {
      updateOne: ({ data }: { data: JsonObject }) => {
        writes.push({ ...data })
        return Promise.resolve({ id: 'abc', email: 'owner@example.com', ...data })
      },
    },
  } as unknown as Payload
  const req = {
    context: {},
    locale: 'en',
    payload,
    t: (key: string) => key,
    user: { id: 'other', collection: 'users', email: 'caller@example.com' },
  } as unknown as PayloadRequest

  const args = {
    id: 'abc',
    autosave: false,
    collectionConfig,
    config,
    data: { password: 'ReplacementPassword123!' },
    depth: 0,
    docWithLocales: { id: 'abc', email: 'owner@example.com' },
    draftArg: false,
    fallbackLocale: null,
    filesToUpload: [],
    locale: 'en',
    overrideAccess,
    overrideLock: true,
    payload,
    req,
    select: undefined,
    showHiddenFields: false,
  } as unknown as SharedUpdateDocumentArgs<CollectionSlug>

  await updateDocument(args)

  return writes
}

describe('updateDocument', () => {
  it('saves a new password when password update access is overridden', async () => {
    const [write] = await updatePassword({ overrideAccess: true })

    expect(write?.hash).toBeTypeOf('string')
    expect(write?.salt).toBeTypeOf('string')
  })

  it('keeps the stored credentials when password update access is denied', async () => {
    const writes = await updatePassword({ overrideAccess: false })

    expect(writes).toHaveLength(1)
    expect(writes[0]).not.toHaveProperty('hash')
    expect(writes[0]).not.toHaveProperty('salt')
  })
})
