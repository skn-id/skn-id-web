import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const a='00000000-0000-4000-8000-000000000001', b=a.slice(0,-1)+'2'
await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema auth to authenticated; create table auth.users(id uuid primary key); insert into auth.users values ('${a}'),('${b}');create function auth.uid() returns uuid language sql stable as $$select current_setting('test.uid')::uuid$$;`)
await db.exec(readFileSync('supabase/migrations/20261229090033_profiles.sql','utf8'))
await db.exec('set role anon')
await assert.rejects(db.query('select * from profiles'),{code:'42501'})
await db.exec(`set role authenticated; set test.uid='${a}';insert into profiles(display_name) values ('A');set test.uid='${b}'`)
assert.equal((await db.query('select * from profiles')).rows.length,0)
assert.equal((await db.query("update profiles set display_name='B'")).affectedRows,0)
await assert.rejects(db.query(`insert into profiles(user_id,display_name) values ('${a}','B')`),{code:'42501'})
await db.exec(`insert into profiles(display_name) values ('B');update profiles set display_name='C'; reset role;delete from auth.users where id='${b}'`)
assert.deepEqual((await db.query('select display_name from profiles')).rows,[{display_name:'A'}])
console.log('profile isolation checks passed')
await db.close()
