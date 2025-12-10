import { domainKnowledgeService } from '../DomainKnowledgeService'
import fs from 'fs'
import path from 'path'

describe('DomainKnowledgeService – permutation registry', () => {
  const permutationsPath = path.join(process.cwd(), 'src', 'config', 'permutations.json')
  const permutations = JSON.parse(fs.readFileSync(permutationsPath, 'utf-8'))

  beforeAll(() => {
    // Mock global fetch so that it returns the permutations JSON when requested
    global.fetch = jest.fn().mockImplementation((url: string) => {
      if (url.endsWith('/config/permutations.json')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(permutations),
        } as any)
      }

      // Fallback: anything else returns 404
      return Promise.resolve({
        ok: false,
        status: 404,
        json: () => Promise.resolve({}),
      } as any)
    }) as unknown as typeof fetch
  })

  afterAll(() => {
    // @ts-ignore – restore undefined to cleanup
    global.fetch = undefined
  })

  it('loads permutation registry successfully', async () => {
    const registry = await domainKnowledgeService.getPermutationRegistry()

    expect(registry.types.length).toBe(permutations.types.length)
    expect(registry.types).toEqual(expect.arrayContaining(['3M SORA', '5-Yrs Fixed']))
  })
}) 