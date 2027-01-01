// Run only on a local connected build with an intercepted fixture service.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin = process.env.LOGIN_TEST_ORIGIN || "http://localhost:3000";
assert(["localhost","127.0.0.1"].includes(new URL(origin).hostname));
const key = "skn-pending-questionnaire-v1";
const b = await chromium.launch({channel:"chrome"});
try {
  for (const state of ["truncated","invalid","expired","storage blocked"]) {
    const p = await b.newPage();
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror",e=>errors.push(e.name));
    await p.route("https://**",r=>r.abort());
    await p.addInitScript(({key,state})=>{
      const record={transfer:{action:"save",draft:{step:"age"}},email:"",expires:Date.now()+(state==="expired"?-1:300000)};
      if(state==="storage blocked"){
        Object.defineProperty(window,"sessionStorage",{get(){throw new DOMException("Blocked","SecurityError")}});
      } else sessionStorage.setItem(key,state==="truncated"?"{":JSON.stringify(record));
    },{key,state});
    await p.goto(origin+"/#signin");
    await p.locator(".realLogin").waitFor();
    if (state==="storage blocked") {
      await p.fill("[name=email]","person@example.com");
      await p.getByRole("button",{name:"Continue with email"}).click();
      await p.getByRole("alert").filter({hasText:"Allow site storage"}).waitFor();
      assert.equal(await p.locator(".realLogin .primary").isDisabled(),false);
    } else {
      assert.equal(await p.evaluate(k=>sessionStorage.getItem(k)===null,key),true,state);
      assert.equal(await p.locator(".realLogin input[type=checkbox]").count(),0);
    }
    assert.deepEqual(errors,[]);
    await p.close();
    console.log(state,"passed");
  }
} finally {await b.close()}
