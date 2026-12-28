// Run from a secured backup host with its own encrypted storage.
import {createClient} from '@supabase/supabase-js'
import {mkdir,writeFile} from 'node:fs/promises'
import {join,isAbsolute} from 'node:path'
const base=process.env.BACKUP_DIRECTORY
if(!base||!isAbsolute(base))throw Error('Set BACKUP_DIRECTORY to a private encrypted storage location')
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false}})
const dir=join(base,new Date().toISOString().replaceAll(':','-'))
await mkdir(dir,{mode:0o700})
const manifest={}
for(const table of ['users','categories','collections','products','collection_products','product_variants','product_media','site_settings','enquiries','activity_log','enquiry_alerts']){
 const key=({site_settings:'singleton',collection_products:'collection_id',enquiry_alerts:'enquiry_id'})[table]||'id'
 const rows=[]
 for(let i=0;;i+=500){
  let query=db.from(table).select('*').order(key)
  if(table==='collection_products')query=query.order('product_id')
  const {data}=await query.range(i,i+499).throwOnError()
  rows.push(...data)
  if(data.length<500)break
 }
 await writeFile(join(dir,table+'.json'),JSON.stringify(rows),{mode:0o600})
 manifest[table]=rows.length
}
for(const name of ['gallery-images','gallery-models']){
 const bucket=db.storage.from(name)
 await mkdir(join(dir,name),{mode:0o700})
 let count=0
 for(;;){
 const {data,error}=await bucket.list('',{limit:100,offset:count,sortBy:{column:'name',order:'asc'}})
 if(error)throw error
 for(const item of data){
 if(!/^[a-f0-9-]+\.(webp|glb)$/.test(item.name))throw Error('Unexpected object path')
 const file=await bucket.download(item.name)
 if(file.error)throw file.error
 await writeFile(join(dir,name,item.name),new Uint8Array(await file.data.arrayBuffer()),{mode:0o600})
 count++
 }
 if(data.length<100)break
 }
 manifest[name]=count
}
await writeFile(join(dir,'complete.json'),JSON.stringify(manifest))
console.log('Application data and media export completed',manifest)
