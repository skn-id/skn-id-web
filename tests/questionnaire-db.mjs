import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const a='00000000-0000-4000-8000-000000000001', b=a.slice(0,-1)+'2'
await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema auth to authenticated; create table auth.users(id uuid primary key); insert into auth.users values ('${a}'),('${b}');create function auth.uid() returns uuid language sql stable as $$select current_setting('test.uid')::uuid$$;`)
import {core} from '../domain/questions.ts'
import {readdirSync} from 'node:fs'
const file=readdirSync('supabase/migrations').find(x=>x.endsWith('_questionnaire_records.sql'))
await db.exec(readFileSync('supabase/migrations/'+file,'utf8'))
const table='public.questionnaire_records'
const count=async()=> (await db.query('select * from '+table)).rows.length
await db.exec('set role anon')
await assert.rejects(count(),{code:'42501'})
await db.exec(`set role authenticated;set test.uid='${a}'`)
const insert=answers=>db.query(`insert into ${table}(answers,step,consent_version) values ($1,0,'fictional-adult-v1')`,[JSON.stringify(answers)])
for(const bad of [{age:'Under 18'},{age:'invalid'},{photo:'xx'},{concerns:['None','Pigmentation']}])await assert.rejects(insert(bad),{code:'P0001'})
await insert({})
await assert.rejects(insert({}),{code:'23505'})
const finish=answers=>db.query(`update ${table} set answers=$1,revision=2,step=11,submitted=true returning id`,[JSON.stringify(answers)])
await assert.rejects(finish({}),{code:'P0001'})
await assert.rejects(db.query('update '+table+' set step=3'),{code:'40001'})
await db.exec(`set test.uid='${b}'`)
assert.equal(await count(),0)
assert.equal((await db.query('delete from '+table)).affectedRows,0)
await db.exec(`set test.uid='${a}'`)
const answers=Object.fromEntries(core.map(q=>[q.id,q.multiple?[q.options[1]]:q.options[1]]))
assert.equal((await finish(answers)).rows.length,1)
assert.equal((await db.query('update '+table+' set revision=3')).affectedRows,0)
assert.equal((await db.query('delete from '+table)).affectedRows,0)
await insert({})
assert.equal(await count(),2)
console.log('Passed isolation, validation, stale writes, single draft, immutable submission and retake')
await db.close()
