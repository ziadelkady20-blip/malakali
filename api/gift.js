import handler from '../netlify/functions/gift.mjs'

export default async function giftEndpoint(req,res) {
  const routes = {status:'/api/status',unlock:'/api/unlock',content:'/api/content',logout:'/api/logout',preview:'/preview'}
  const action = req.query.action
  if (typeof action !== 'string' || !Object.hasOwn(routes,action)) return res.status(404).end()
  const url = new URL(routes[action],'https://malakali.vercel.app')
  if (typeof req.query.key === 'string') url.searchParams.set('key',req.query.key)
  const body = req.method === 'POST' ? JSON.stringify(req.body) : undefined
  const response = await handler(new Request(url,{
    method:req.method, body,
    headers:{cookie:req.headers.cookie || '', 'content-type':req.headers['content-type'] || ''}
  }))
  response.headers.forEach((value,name)=>res.setHeader(name,value))
  res.statusCode=response.status
  res.end(await response.text())
}
