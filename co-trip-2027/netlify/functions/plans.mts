import { timingSafeEqual, createHash } from 'node:crypto'
import { getStore } from '@netlify/blobs'
import type { Config } from '@netlify/functions'

// Keeps one saved plan per person, so all four phones see the same ones.
// The planner page itself is on GitHub Pages. This is the only part that runs on Netlify.
const PEOPLE = ['Casey', 'Kenny', 'Cade', 'Kevin']
const PAGE = 'https://cjfogerty.github.io'
const MAX_BYTES = 8000

const digest = (value: string) => createHash('sha256').update(value.trim().toLowerCase()).digest()

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Access-Control-Allow-Origin': PAGE, 'Cache-Control': 'no-store' } })
}

export default async (req: Request) => {
  try {
    const code = Netlify.env.get('GROUP_CODE')
    if (!code) return reply({ ok: false, error: 'setup' })

    const body = JSON.parse(await req.text())
    if (!timingSafeEqual(digest(String(body.code ?? '')), digest(code))) return reply({ ok: false, error: 'code' })

    // Each person has their own entry, so two people saving at once can't overwrite each other.
    const store = getStore({ name: 'trip-plans', consistency: 'strong' })
    if (body.action === 'save') {
      if (!PEOPLE.includes(body.person)) return reply({ ok: false, error: 'person' })
      if (!body.plan || typeof body.plan !== 'object' || Array.isArray(body.plan)) return reply({ ok: false, error: 'plan' })
      if (Buffer.byteLength(JSON.stringify(body.plan)) > MAX_BYTES) return reply({ ok: false, error: 'size' })
      await store.setJSON(body.person, body.plan)
    } else if (body.action !== 'load') {
      return reply({ ok: false, error: 'action' })
    }

    const saved = await Promise.all(PEOPLE.map((person) => store.get(person, { type: 'json' })))
    return reply({ ok: true, plans: Object.fromEntries(PEOPLE.map((person, i) => [person, saved[i]])) })
  } catch (err) {
    console.error(err)
    return reply({ ok: false, error: 'server' }, err instanceof SyntaxError ? 400 : 500)
  }
}

export const config: Config = {
  path: '/api/plans',
  method: 'POST',
  // Slows down guessing the group code.
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
