import {describe,it,expect} from "vitest";
import {databaseConfig} from "@/lib/server/database-config";
describe("Supabase strict TLS configuration",()=>{
 const uri="postgresql://test:placeholder@aws-0-eu-central-1.pooler.supabase.com:6543/postgres?sslmode=verify-full";
 it("retains strict TLS and preserves the CA object instead of letting the URL override it",()=>{
  const config=databaseConfig(uri,"test-ca");
  expect(config.ssl).toEqual({ca:"test-ca",rejectUnauthorized:true});
  expect(new URL(config.connectionString!).searchParams.has("sslmode")).toBe(false);
  expect(new URL(config.connectionString!).hostname).toBe("aws-0-eu-central-1.pooler.supabase.com");
 });
 it("fails closed without a Supabase CA",()=>expect(()=>databaseConfig(uri,"")).toThrow());
 it("leaves local integration tests and other hosts unchanged",()=>expect(databaseConfig("postgresql://localhost:5432/test","test-ca")).toEqual({connectionString:"postgresql://localhost:5432/test"}));
});
