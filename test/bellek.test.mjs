// scripts/bellek.cjs: setImmediate davranışı korunur, çalışmış kayıtların bağları kopar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const pre = fileURLToPath(new URL('../scripts/bellek.cjs', import.meta.url));
const run = (code) => execFileSync(process.execPath, ['--require', pre, '-e', code], { encoding: 'utf8' }).trim();

test('bellek: sıra, bağımsız değişken, iptal, hata sonrası sıra ve promisify aynen çalışır', () => {
  const out = run(`
    const log=[]; process.on('uncaughtException',(e)=>log.push(e.message));
    setImmediate((a,b)=>log.push(a+b),1,2); const x=setImmediate(()=>log.push('iptal')); setImmediate(()=>{throw new Error('hata')});
    setImmediate(()=>{log.push('son'); setImmediate(()=>log.push('iç'));}); clearImmediate(x);
    require('util').promisify(setImmediate)('p').then((v)=>{log.push(v); setImmediate(()=>setImmediate(()=>console.log(log.join())));});
    try{setImmediate(5)}catch(e){log.push(e.code)}`);
  assert.equal(out, 'ERR_INVALID_ARG_TYPE,3,hata,son,p,iç');
});

test('bellek: çalışmış kayıtlar zincir oluşturmaz', () => {
  const out = run(`const all=[]; let n=0; for(let i=0;i<50;i++) all.push(setImmediate(()=>{n++}));
    setTimeout(()=>console.log(n, all.filter((x)=>x._idleNext||x._idlePrev).length<=1),30);`);
  assert.equal(out, '50 true');
});
