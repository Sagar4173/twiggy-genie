// Node 20+. Creates five temporary users on a test deployment. Never prints tokens.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
export async function checkToken(origin, request = fetch) {
  const url = new URL(origin)
  assert(['http:', 'https:'].includes(url.protocol) && url.pathname === '/' &&
    !url.search && !url.hash && !url.username && !url.password, 'Supply a plain origin')
  if (url.protocol === 'http:') assert(['localhost','127.0.0.1','[::1]'].includes(url.hostname), 'Remote origins require HTTPS')
  const seen = new Set()
  for (const diet of ['veg','veg','jain','eggetarian','nonveg']) {
    const result = await request(new URL('/api/eval/token',url), {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({diet, allergens:['peanut'], city:'Bengaluru', budget:500})
    })
    assert(result.ok, 'HTTP '+result.status+' for '+diet)
    const data = await result.json()
    const token = data?.token
    assert(typeof token === 'string' && token.length > 0 && !/\s/.test(token),'Invalid token')
    assert(!seen.has(token),'Repeated token')
    seen.add(token)
  }
  return seen.size
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const count = await checkToken(process.argv[2] ?? 'http://localhost:3000')
    console.log('PASS',count,'distinct tokens. User isolation and MCP access require separate tests.')
  } catch (e) {
    console.error(e.code === 'ERR_ASSERTION' ? e.message : 'Check URL, connectivity and JSON response')
    process.exitCode = 1
  }
}
