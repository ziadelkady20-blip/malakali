import test from 'node:test'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
process.env.GIFT_DATA ||= gzipSync(JSON.stringify({reasons:Array(101),envelopes:Array(20)})).toString('base64')
const {default:handler}=await import('./netlify/functions/gift.mjs')
const call=(path,cookie='',password)=>handler(new Request('https://example.org/'+path,{
  headers:{cookie,'Content-Type':'application/json'},
  ...(password?{method:'POST',body:JSON.stringify({password})}:{})
}))
const token=r=>r.headers.get('set-cookie').split(';')[0]
test('Cairo midnight, preview, password, session and expiry',async t=>{
  Object.assign(process.env,{SESSION_SECRET:'x'.repeat(40),MALAK_PASSWORD:'test',PREVIEW_KEY:'abc'})
  let time=Date.parse('2026-12-31T21:59:59Z')
  t.mock.method(Date,'now',()=>time)
  assert.equal((await call('api/content')).status,423)
  assert.equal((await call('api/unlock','','test')).status,423)
  assert.equal((await call('preview?key=wrong')).status,404)
  const preview=token(await call('preview?key=abc'))
  assert.equal((await call('api/content',preview)).status,401)
  const session=token(await call('api/unlock',preview,'test'))
  assert.equal((await call('api/content',session)).status,200)
  assert.equal((await call('api/content',session+'x')).status,423)
  time+=1000
  assert.equal((await (await call('api/status')).json()).isTimeOpen,true)
  assert.equal((await call('api/content')).status,401)
  assert.equal((await call('api/unlock','','bad')).status,401)
  const auth=token(await call('api/unlock','','test'))
  const g=await (await call('api/content',auth)).json()
  assert.equal(g.reasons.length,101)
  assert.equal(g.envelopes.length,20)
  time+=7200001
  assert.equal((await call('api/content',auth)).status,401)
  delete process.env.SESSION_SECRET
  assert.equal((await call('api/status')).status,503)
})
