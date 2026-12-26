import{createServerClient}from"@supabase/ssr";
import{createClient}from"@supabase/supabase-js";
import{cookies}from"next/headers";
import{supabaseConfigured}from"./config";
export async function supabaseServer(){
 if(!supabaseConfigured)return null;
 const store=await cookies();
 return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{
  cookies:{getAll:()=>store.getAll(),setAll:(list)=>{try{list.forEach(({name,value,options})=>store.set(name,value,options))}catch{}}}});
}
// Service role: server only, never import in client components.
export function supabaseAdmin(){
 if(!supabaseConfigured||!process.env.SUPABASE_SERVICE_ROLE_KEY)return null;
 return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
}
