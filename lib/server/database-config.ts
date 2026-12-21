import type {PoolConfig} from "pg";
import {SUPABASE_CA} from "./supabase-ca.generated";
export function databaseConfig(connectionString:string,ca=SUPABASE_CA):PoolConfig{
 const url=new URL(connectionString);
 if(!/^(?:[a-z0-9-]+\.pooler\.supabase\.com|db\.[a-z0-9]+\.supabase\.co)$/.test(url.hostname))return {connectionString};
 if(!ca)throw new Error("Supabase root certificate missing; run the configured build");
 // pg-connection-string overrides the ssl object if SSL parameters are present.
 for(const key of ["sslmode","sslrootcert","sslcert","sslkey","ssl","uselibpqcompat"])url.searchParams.delete(key);
 return {connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true}};
}
