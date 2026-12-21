import {writeFile} from "node:fs/promises";
import {X509Certificate} from "node:crypto";
import pg from "pg";
const source="https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt";
const output=new URL("../lib/server/supabase-ca.generated.ts",import.meta.url);
const value=process.env.DATABASE_URL;
let phase="configuration";
try{
 if(value&&/^(?:[a-z0-9-]+\.pooler\.supabase\.com|db\.[a-z0-9]+\.supabase\.co)$/.test(new URL(value).hostname)){
  phase="certificate_download";
  const response=await fetch(source,{redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error("Certificate download failed");
  const pem=await response.text();
  const certificate=new X509Certificate(pem);
  if(!certificate.ca||!certificate.subject.includes("Supabase")||!certificate.verify(certificate.publicKey)||Date.parse(certificate.validTo)<=Date.now()||Date.parse(certificate.validFrom)>Date.now())throw new Error("Invalid Supabase CA");
  await writeFile(output,"// Generated from the documented Supabase CA URL. Public certificate only.\nexport const SUPABASE_CA: string = "+JSON.stringify(certificate.toString())+";\n");
  console.log("Supabase CA installed; strict certificate and hostname verification retained.");
  if(process.env.VERCEL_ENV==="production"){
   phase="database_preflight";
   const url=new URL(value);
   for(const key of ["sslmode","sslrootcert","sslcert","sslkey","ssl","uselibpqcompat"])url.searchParams.delete(key);
   const pool=new pg.Pool({connectionString:url.toString(),ssl:{ca:certificate.toString(),rejectUnauthorized:true},max:1,connectionTimeoutMillis:10000});
   try{await pool.query("select 1");console.log("Supabase production preflight: verified TLS and read-only query succeeded.");}
   finally{await pool.end();}
  }
 }
}catch(error){
 const allowed=["28P01","28000","42501","42P01","42703","CERT_HAS_EXPIRED","SELF_SIGNED_CERT_IN_CHAIN","DEPTH_ZERO_SELF_SIGNED_CERT","UNABLE_TO_VERIFY_LEAF_SIGNATURE","UNABLE_TO_GET_ISSUER_CERT_LOCALLY","ERR_TLS_CERT_ALTNAME_INVALID","ENOTFOUND","ETIMEDOUT","ECONNREFUSED","ECONNRESET","EHOSTUNREACH"];
 const code=allowed.includes(error?.code)?error.code:"unclassified";
 console.error("Supabase preflight failed:",phase,code);
 process.exitCode=1;
}
