import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Readable} from 'node:stream'
import {validateGlb} from '../../src/platform/project-file.js'
import {projectMiddleware} from '../../services/projects.mjs'

function makeGlb(totalBytes=20,jsonChunkLength=0,magic=0x46546c67){
  const bytes=new Uint8Array(totalBytes)
  const view=new DataView(bytes.buffer)
  view.setUint32(0,magic,true)
  view.setUint32(4,2,true)
  view.setUint32(8,totalBytes,true)
  view.setUint32(12,jsonChunkLength,true)
  view.setUint32(16,0x4e4f534a,true)
  return bytes
}

async function postExport(middleware,file,bytes){
  const req=Readable.from([Buffer.from(bytes)])
  req.method='POST'
  req.url=`/?file=${encodeURIComponent(file)}`
  req.headers={
    host:'127.0.0.1:5173',
    origin:'http://127.0.0.1:5173',
    'x-humanoit':'projects',
    'content-type':'application/octet-stream'
  }
  req.socket={remoteAddress:'127.0.0.1',encrypted:false}

  let status=200
  let body=''
  const headers=new Map()
  const res={
    destroyed:false,
    setHeader(name,value){headers.set(name.toLowerCase(),value)},
    writeHead(code,extra={}){
      status=code
      for(const [k,v] of Object.entries(extra))headers.set(k.toLowerCase(),v)
    },
    end(chunk=''){body+=chunk.toString()}
  }
  await middleware(req,res)
  return {status,headers,body:body?JSON.parse(body):null}
}

test('validateGlb accepts valid GLB headers regardless of extension case',()=>{
  assert.doesNotThrow(()=>validateGlb('model.glb',makeGlb()))
  assert.doesNotThrow(()=>validateGlb('model.GLB',makeGlb()))
  assert.doesNotThrow(()=>validateGlb('model.Glb',makeGlb()))
  assert.throws(()=>validateGlb('model.obj',makeGlb()),{status:400})
  assert.throws(()=>validateGlb('model.GLB',makeGlb(20,0,0x12345678)),{status:400})
  assert.throws(()=>validateGlb('model.GLB',new Uint8Array(12)),{status:400})
})

test('projectMiddleware routes uppercase GLB exports through validateGlb and saves valid files',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'humanoit-glb-case-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const middleware=projectMiddleware(dir)

  // Invalid GLB must reach validateGlb (not fail earlier as an invalid project name) and write nothing.
  const bad=await postExport(middleware,'hero.GLB',makeGlb(20,0,0x12345678))
  assert.equal(bad.status,400)
  assert.equal(bad.body?.error,'Incomplete GLB export.')
  assert.deepEqual(await readdir(dir),[])

  // Valid uppercase GLB must save cleanly.
  const payload=makeGlb()
  const good=await postExport(middleware,'hero.GLB',payload)
  assert.equal(good.status,200)
  assert.equal(good.body?.file,'hero.GLB')
  assert.equal(good.body?.hasThumbnail,false)
  assert.deepEqual(new Uint8Array(await readFile(join(dir,'hero.GLB'))),payload)
})
