import {createClient} from '@supabase/supabase-js'
import {playlistApi} from '../server/irifi.js'

export function hostedShelf(env){
  const url=env.VITE_SUPABASE_URL
  const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}
  const admin=createClient(url,env.IRIFI_SUPABASE_SERVICE_KEY,options)
  return {
    async owner(token){
      const user=createClient(url,env.VITE_SUPABASE_PUBLISHABLE_KEY,{
        ...options,global:{headers:{Authorization:'Bearer '+token}}
      })
      const {data,error}=await user.rpc('irifi_owner_active')
      return !error&&data===true
    },
    async load(){
      const {data,error}=await admin.from('irifi_shelf').select('version,lists').eq('id',1).single()
      if(error)throw Error('Shelf unavailable')
      return data
    },
    async save(version,lists){
      const {data,error}=await admin.from('irifi_shelf').update({version:version+1,lists})
        .eq('id',1).eq('version',version).select('id')
      if(error)throw Error('Save unavailable')
      return data.length===1
    }
  }
}

let handler
export default function irifi(req,res){
  if(!process.env.IRIFI_SUPABASE_SERVICE_KEY||!process.env.VITE_SUPABASE_URL||!process.env.VITE_SUPABASE_PUBLISHABLE_KEY){
    res.statusCode=503
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify({message:'Playlist storage is not configured.'}))
    return
  }
  handler??=playlistApi(hostedShelf(process.env),process.env)
  return handler(req,res)
}
