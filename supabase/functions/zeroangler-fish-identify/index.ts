import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const ALLOWED_ORIGINS = new Set(["https://jcsorillo.github.io"]);
const MAX_BYTES = 5 * 1024 * 1024;
let cachedToken = "", tokenExpiresAt = 0;
function json(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), { status, headers: {
    "Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store, private",
    "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Vary":"Origin",
    "Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"apikey, authorization, content-type, x-zeroangler-consent",
    "Access-Control-Allow-Methods":"POST, OPTIONS"
  }});
}
function keyFromEnv(name: string, fallback: string) {
  const raw=Deno.env.get(name);
  if(raw){try{const parsed=JSON.parse(raw);if(parsed.default)return String(parsed.default);}catch{return raw;}}
  return Deno.env.get(fallback)??"";
}
function clientIp(req:Request){const forwarded=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();return(req.headers.get("cf-connecting-ip")??req.headers.get("x-real-ip")??forwarded??"unknown").slice(0,100);}
async function timedFetch(url:string,init:RequestInit,ms=20000){const c=new AbortController(),timer=setTimeout(()=>c.abort(),ms);try{return await fetch(url,{...init,signal:c.signal});}finally{clearTimeout(timer);}}
async function consumeQuota(ip:string,secret:string,baseUrl:string){
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ip));
  const ipHash=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");
  const base=baseUrl.endsWith("/")?baseUrl.slice(0,-1):baseUrl;
  const r=await timedFetch(base+"/rest/v1/rpc/consume_fish_scan_quota",{
    method:"POST",
    headers:{apikey:secret,Authorization:"Bearer "+secret,"Content-Type":"application/json"},
    body:JSON.stringify({p_ip_hash:ipHash,p_limit:8})
  },8000);
  if(!r.ok)throw new Error("Secure scan quota service unavailable.");
  return (await r.json().catch(()=>false))===true;
}
async function fishialToken(id:string,secret:string){if(cachedToken&&Date.now()<tokenExpiresAt)return cachedToken;const r=await timedFetch("https://api-recognition.fishial.ai/v2/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({client_id:id,client_secret:secret})});const d=await r.json().catch(()=>({}));if(!r.ok||typeof d.access_token!=="string")throw new Error("Provider authentication failed.");cachedToken=d.access_token;tokenExpiresAt=Date.now()+9*60*1000;return cachedToken;}
Deno.serve(async(req:Request)=>{
  const origin=req.headers.get("origin")??"";
  if(!ALLOWED_ORIGINS.has(origin))return new Response(null,{status:403});
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"apikey, authorization, content-type, x-zeroangler-consent","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"}});
  if(req.method!=="POST")return json({message:"Method not allowed."},405,origin);
  const publishable=keyFromEnv("SUPABASE_PUBLISHABLE_KEYS","SUPABASE_ANON_KEY"),supplied=req.headers.get("apikey")??"",auth=req.headers.get("authorization")??"",bearer=auth.startsWith("Bearer ")?auth.slice(7):"",consent=req.headers.get("x-zeroangler-consent")??"";
  if(!publishable||supplied!==publishable||bearer!==publishable||consent!=="fishial-photo-analysis-v1")return json({message:"A valid app request and explicit photo consent are required."},401,origin);
  const id=Deno.env.get("FISHIAL_CLIENT_ID")??"",secret=Deno.env.get("FISHIAL_CLIENT_SECRET")??"";
  if(!id||!secret)return json({message:"Fish identification is not configured yet. The camera and trip journal are still available."},503,origin);
  if((req.headers.get("content-type")??"").toLowerCase()!=="image/jpeg")return json({message:"Please send a camera photo in JPEG format."},415,origin);
  const length=Number(req.headers.get("content-length")??"0");if(length>MAX_BYTES)return json({message:"Photo exceeds the 5 MB scan limit."},413,origin);
  const bytes=new Uint8Array(await req.arrayBuffer());if(!bytes.length||bytes.length>MAX_BYTES)return json({message:"Photo is empty or exceeds the 5 MB scan limit."},413,origin);
  if(!(bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff))return json({message:"The scan photo could not be validated as JPEG."},415,origin);
  const ip=clientIp(req),serviceKey=keyFromEnv("SUPABASE_SECRET_KEYS","SUPABASE_SERVICE_ROLE_KEY"),baseUrl=Deno.env.get("SUPABASE_URL")??"";
  if(ip==="unknown"||!serviceKey||!baseUrl)return json({message:"Secure scan protection is temporarily unavailable. Please try again later."},503,origin);
  try{
    const permitted=await consumeQuota(ip,serviceKey,baseUrl);
    if(!permitted)return json({message:"Scan limit reached for this connection. Try again later."},429,origin);
  }catch{return json({message:"Secure scan protection is temporarily unavailable. Please try again later."},503,origin);}
  try{
    const token=await fishialToken(id,secret),scan=await timedFetch("https://api-recognition.fishial.ai/v2/recognize",{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"image/jpeg","Fishial-Fish-Detection-Threshold":"0.65"},body:bytes});
    const data=await scan.json().catch(()=>({}));if(!scan.ok)return json({message:data.message||"The fish identification provider could not analyze this image."},scan.status===429?429:502,origin);
    const definitions=data.definitions&&typeof data.definitions==="object"?data.definitions:{},matches:{commonName:string;scientificName:string;confidence:number}[]=[];
    for(const object of Array.isArray(data.objects)?data.objects.slice(0,5):[])for(const candidate of Array.isArray(object.species)?object.species.slice(0,3):[]){
      const detail=definitions[candidate.id]??{},scientificName=String(detail.scientificName??"").slice(0,100),commonName=String(detail.commonName||scientificName||"Unknown species").slice(0,100),confidence=Math.max(0,Math.min(1,Number(candidate.certainty)||0));
      if(!matches.some(x=>x.scientificName===scientificName&&scientificName))matches.push({commonName,scientificName,confidence});
    }
    matches.sort((a,b)=>b.confidence-a.confidence);
    return json({ok:true,matches:matches.slice(0,3),detectedFish:Array.isArray(data.objects)?data.objects.length:0},200,origin);
  }catch{return json({message:"Fish identification is temporarily unavailable. Please try again later."},502,origin);}
});
