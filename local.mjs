import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import handler from './netlify/functions/gift.mjs'
process.env.SESSION_SECRET ||= randomBytes(32).toString('hex')
process.env.PREVIEW_KEY ||= randomBytes(16).toString('hex')
process.env.MALAK_PASSWORD ||= 'demo'
const base='http://127.0.0.1:3000'
createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,base)
    const type=new Map([['/','text/html'],['/app.js','text/javascript'],['/style.css','text/css']]).get(url.pathname)
    if(type){
      res.setHeader('Content-Type',type+'; charset=utf-8')
      return res.end(await readFile('public'+(url.pathname==='/'?'/index.html':url.pathname)))
    }
    const chunks=[]
    for await(const part of req) chunks.push(part)
    const result=await handler(new Request(url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined}))
    res.writeHead(result.status,Object.fromEntries(result.headers))
    res.end(Buffer.from(await result.arrayBuffer()))
  } catch {res.writeHead(500);res.end()}
}).listen(3000,'127.0.0.1',()=>console.log(base+'/preview?key='+encodeURIComponent(process.env.PREVIEW_KEY)))
