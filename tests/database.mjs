import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const sql = (s) => db.exec(s);
const first = async (s) => Object.values((await db.query(s)).rows[0])[0];
const uid = "10000000-0000-4000-8000-000000000001";
await sql(`create role anon; create role authenticated; create role service_role bypassrls;
 create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;
 grant usage on schema auth to authenticated;
 create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text); alter table storage.objects enable row level security;
 grant usage on schema storage to authenticated; grant all on storage.objects to authenticated;`);
const dir = "supabase/migrations/";
for (const file of readdirSync(dir).sort())
  await sql(readFileSync(dir + file, "utf8"));
await sql(`insert into auth.users values ('${uid}');
 insert into users(id,display_name) values ('${uid}','Test');
 insert into products(category_id,name,slug) select id,'Test','test' from categories limit 1;
 set role anon;`);
assert.equal(await first("select count(*) from products"), 0);
assert.equal(await first("select phone from site_settings"), "+917015786709");
await assert.rejects(sql("delete from products"));
await sql(`reset role; set test.uid='${uid}'; set role authenticated;`);
assert.equal(await first("select is_admin()"), false);
await assert.rejects(sql("update users set active=true"));
await sql(
  "reset role; update users set active=true; set role authenticated; update products set visible=true",
);
assert.equal(await first("select is_admin()"), true);
await sql("reset role; set role anon");
assert.equal(await first("select count(*) from products"), 1);
console.log("Catalogue access passed");
await assert.rejects(sql("select * from enquiries"));
await assert.rejects(
  sql("insert into enquiries(name,phone) values ('Test','0000000000')"),
);
const insert =
  "insert into enquiries(name,phone,product_id,product_name) select 'Test','0000000000',id,name from products";
await sql("reset role");
await sql("begin; " + insert + "; rollback");
assert.equal(await first("select count(*) from enquiry_alerts"), 0);
await sql(insert + "; set role authenticated; delete from products");
assert.equal(await first("select count(*) from enquiry_alerts"), 1);
assert.equal(
  await first("select product_name from enquiries where product_id is null"),
  "Test",
);
await assert.rejects(sql("update enquiries set status='Unknown'"));
await sql("reset role; update users set active=false; set role authenticated");
assert.equal(await first("select count(*) from enquiries"), 0);
console.log(
  "Enquiry privacy, transactional alerts and product deletion passed",
);
await db.close();
