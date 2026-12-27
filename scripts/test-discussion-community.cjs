// Run with node. Network-free protocol checks against the actual KT transport.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto').webcrypto;
const asset = name => fs.readFileSync(path.join(__dirname, '../assets/kt-discussion-' + name + '.html'), 'utf8');
const script = asset('remote').match(/<script>([\s\S]*?)<\/script>/)[1];
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const request = {pageKey:'collectibles.equipment', locale:'en', guideVersion:'Public v0.58c'};
const origin = 'https://discussion.carambi.com';
const defaults = Object.fromEntries([...asset('config').matchAll(/name="([^"]+)" content="([^"]+)"/g)].map(m => [m[1],m[2]]));
function setup(enabled, deny = false) {
  const meta = {...defaults, 'kt-discussion-community':enabled ? 'on' : 'off'};
  const store = new Map(), calls = [];
  let result;
  const env = {
    window:{}, location:{hostname:'killigans-treasure.carambi.com'}, URL, crypto, AbortController, setTimeout, clearTimeout,
    document:{querySelector:selector => ({content:meta[selector.split('"')[1]]})},
    localStorage:{getItem:k=>store.get(k), setItem(k,v) { if (deny) throw Error(); store.set(k,v); }, removeItem:k=>store.delete(k)},
    fetch:async (input, init) => {
      const url = new URL(input);
      assert.equal(url.origin,origin);
      assert.equal(init.credentials,'omit');
      assert.equal(init.referrerPolicy,'no-referrer');
      calls.push({path:url.pathname, params:Object.fromEntries(url.searchParams), body:init.body && JSON.parse(init.body), method:init.method});
      return {status:result.status, ok:result.status<300, json:async()=>result.data};
    },
  };
  vm.runInNewContext(script, env);
  return {api:env.window.__ktDiscussionRemoteTransport, calls, respond:(status,data) => { result = {status,data}; }};
}
async function run() {
  for (const enabled of [false,true]) {
    const {api, calls, respond} = setup(enabled);
    assert.equal(api.reactionVersion, enabled ? 3 : 2);
    respond(200, {ok:true});
    const target = {target:id(1), afterReply:id(2)};
    await api.readDiscussion({...request, section:'persistent', ...target});
    assert.deepEqual(calls.at(-1).params, {...request,section:'persistent',...(enabled ? {paged:'1',spoilerAware:'1',...target} : {})});
    await api.readSummary({...request,scope:'all',category:'help',unresolved:'1'});
    assert.deepEqual(calls.at(-1).params,{locale:'en',guideVersion:request.guideVersion,scope:'all',...(enabled ? {category:'help',unresolved:'1'} : {})});
    const until = Date.now()+900000, receipt = 'a'.repeat(64);
    respond(201,{commentId:id(1),receipt,until});
    const input = {...request,body:'example',displayName:'',category:'help',spoiler:'story',parentCommentId:null,replyToCommentId:null};
    const posted = await api.postComment(input);
    const first = calls.at(-1).body.community;
    assert(!('receipt' in posted));
    if (!enabled) {
      assert.equal(first,undefined);
      assert.equal(api.control(id(1)),null);
      await assert.rejects(api.change(id(1),'withdraw'));
      await assert.rejects(api.readReactions({...request,commentIds:[id(1)],reactionVersion:3}));
      continue;
    }
    assert.match(first.participant,/^[a-f0-9]{64}$/);
    assert.deepEqual(first,{participant:first.participant,category:'help',spoiler:'story'});
    assert.deepEqual(Object.keys(api.control(id(1))),['until']);
    await assert.rejects(api.readDiscussion({...request,section:'current',...target,cursor:'x'}));
    await assert.rejects(api.readDiscussion({...request,section:'current',afterReply:id(2)}));
    await assert.rejects(api.change(id(9),'withdraw'));
    const reply = {...input,parentCommentId:id(1),replyToCommentId:id(3)};
    respond(201,{commentId:id(4),receipt:'b'.repeat(64),until:Date.now()-1});
    await api.postComment(reply);
    assert.deepEqual(calls.at(-1).body.community,{participant:first.participant,spoiler:'story'});
    assert.equal(calls.at(-1).body.replyToCommentId,id(3));
    await assert.rejects(api.change(id(4),'withdraw'));
    respond(201,{commentId:id(5)});
    assert.equal((await api.postComment({...reply,parentCommentId:id(9),replyToCommentId:id(9)})).savedControl,false);
    assert.notEqual(calls.at(-1).body.community.participant,first.participant);
    assert.equal(api.control(id(5)),null);
    respond(409,{ok:false});
    await assert.rejects(api.change(id(1),'withdraw'));
    assert(api.control(id(1)));
    respond(200,{ok:true});
    for (const resolved of [true,false]) {
      await api.change(id(1),'resolve',resolved);
      assert.deepEqual(calls.at(-1),{method:'POST',path:'/v1/discussion/control',params:{},body:{commentId:id(1),receipt,action:'resolve',resolved}});
    }
    await api.change(id(1),'withdraw');
    assert.deepEqual(calls.at(-1).body,{commentId:id(1),receipt,action:'withdraw'});
    assert.equal(api.control(id(1)),null);
    assert(!JSON.stringify(calls.filter(c=>!c.path.endsWith('/control'))).includes(receipt));
  }
  const {api,respond} = setup(true,true);
  respond(201,{commentId:id(6),receipt:'c'.repeat(64),until:Date.now()+60000});
  assert.equal((await api.postComment(request)).savedControl,false);
  assert(api.control(id(6)));
  console.log('KT legacy and community request, receipt, expiry, isolation and storage checks PASS');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
