import { createHmac, timingSafeEqual } from 'node:crypto'
import gift from '../../content.mjs'

export const config = {
  path: ['/api/status','/api/unlock','/api/content','/api/logout','/preview'],
  rateLimit: {windowLimit: 30, windowSize: 60, aggregateBy: ['ip'], action: 'rate_limit'}
}

const unlockAt = Date.parse('2027-01-01T00:00:00+02:00')
const equal = (a,b) => {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x,y)
}

export default async function handler(req) {
  const {SESSION_SECRET:secret,MALAK_PASSWORD:password,PREVIEW_KEY:key} = process.env
  const url = new URL(req.url)
  const route = url.pathname
  const headers = new Headers({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'})
  const json = (body,status=200) => Response.json(body,{status,headers})
  if (!gift || !secret || secret.length<32 || !password || password.length>128)
    return json({error:'إعدادات الموقع غير مكتملة.'},503)

  const now = Date.now()
  const sign = data => createHmac('sha256',secret).update(JSON.stringify([data,password,key])).digest('base64url')
  const raw = req.headers.get('cookie')?.match(/(?:^|;\s*)malak_gift=([^;]+)/)?.[1] || ''
  const [role,expiry,mac] = raw.split('.')
  const valid = Number(expiry)>now && equal(sign(role+'.'+expiry),mac || '')
  const branchPreview = process.env.VERCEL_ENV === 'preview'
    && process.env.VERCEL_GIT_COMMIT_REF === 'gift-preview'
    && process.env.GIFT_PREVIEW === 'enabled'
  const preview = branchPreview || (valid && (role==='preview' || role==='test') && Boolean(key))
  const authenticated = valid && (role==='open' || role==='test')
  const isTimeOpen = now>=unlockAt || preview
  function issue(name,seconds=7200) {
    const data = name+'.'+(now+seconds*1000)
    const secure = url.protocol==='https:' ? '; Secure' : ''
    headers.set('Set-Cookie','malak_gift='+data+'.'+sign(data)+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+seconds+secure)
  }
  if(req.method==='GET' && route==='/preview'){
    if(!key || !equal(key,url.searchParams.get('key') || '')) return json({},404)
    issue('preview')
    headers.set('Location','/')
    return new Response(null,{status:302,headers})
  }
  if(req.method==='GET' && route==='/api/status')
    return json({serverNow:now,unlockAt,isTimeOpen,isPreview:preview,isAuthenticated:authenticated})
  if(req.method==='POST' && route==='/api/logout'){
    issue('closed',0)
    return json({ok:true})
  }
  if(!isTimeOpen) return json({error:'المفاجأة لسه مستنية ليلة رأس السنة ❤️'},423)
  if(req.method==='POST' && route==='/api/unlock'){
    if(!req.headers.get('content-type')?.startsWith('application/json')) return json({},415)
    const body = await req.json().catch(()=>null)
    if(typeof body?.password!=='string' || !equal(password,body.password))
      return json({error:'كلمة السر مش صحيحة، جرّبي تاني ❤️'},401)
    issue(preview?'test':'open')
    return json({ok:true})
  }
  if(req.method==='GET' && route==='/api/content')
    return authenticated ? json(gift) : json({error:'locked'},401)
  return json({},404)
}
