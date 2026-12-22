import test from 'node:test'
import assert from 'node:assert/strict'
import { checkToken } from './check-token.mjs'
const base = 'http://localhost:3000'
test('four diets with a repeated profile', async () => {
  const calls = []
  assert.equal(await checkToken(base,async (url,options)=>{
    assert.equal(url.pathname,'/api/eval/token')
    assert.equal(options.method,'POST')
    calls.push(JSON.parse(options.body).diet)
    return Response.json({token:'fixture'+calls.length})
  }),5)
  assert.deepEqual(calls,['veg','veg','jain','eggetarian','nonveg'])
})
for (const [label,reply] of Object.entries({
  duplicate:()=>Response.json({token:'same'}),
  missing:()=>Response.json({}),
  invalid:()=>Response.json({token:' '}),
  forbidden:()=>new Response(null,{status:403})
})) test(label,()=>assert.rejects(checkToken(base,reply),{code:'ERR_ASSERTION'}))
