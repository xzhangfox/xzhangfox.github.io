import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
const source=fs.readFileSync(new URL('../lib/morphoKinematics.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const {createGlassGait,flightWings,localToGlass,glassToLocal}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
test('local toes map back to the same glass coordinates at every body heading',()=>{
  for(let angle=-Math.PI;angle<Math.PI;angle+=.2){const body={x:245,y:180,angle,scale:.35},p={x:32,y:-22};const result=glassToLocal(localToGlass(p,body),body);assert.ok(Math.hypot(result.x-p.x,result.y-p.y)<1e-10)}
})
test('planted feet stay fixed while the body walks over them; three feet always support it',()=>{
  const gait=createGlassGait();let previous=null,contacts=0
  for(let frame=0;frame<720;frame++){
    const t=frame/60,legs=gait.step(1/60,{x:200+t*3,y:250-t,angle:-1.1,scale:.38},true)
    assert.equal(legs.length,4);assert.ok(legs.filter(l=>l.planted).length>=3)
    legs.forEach((leg,i)=>{assert.ok(Number.isFinite(leg.knee.x)&&Number.isFinite(leg.knee.y));if(previous?.[i].planted&&leg.planted)assert.deepEqual(leg.world,previous[i].world,'stance toes cannot slide')})
    contacts+=gait.drain().length;previous=legs
  }
  assert.ok(contacts>20&&contacts<35,'a contact is emitted per touchdown, not per frame')
  gait.reset();assert.deepEqual(gait.drain(),[])
})
test('a resting butterfly leaves no fake walking tracks and never plants over an opening',()=>{
  const gait=createGlassGait(),body={x:200,y:180,angle:-Math.PI/2,scale:.4}
  for(let i=0;i<100;i++)gait.step(1/60,body,false)
  assert.deepEqual(gait.drain(),[])
  for(let i=0;i<360;i++)gait.step(1/60,body,true,()=>false)
  assert.deepEqual(gait.drain(),[])
})
test('stance knees bend outwards and preserve both segment lengths',()=>{
  const gait=createGlassGait(),angle=-1.3
  for(let i=0;i<600;i++){
    const t=i/60,legs=gait.step(1/60,{x:200+Math.cos(angle)*3*t,y:220+Math.sin(angle)*3*t,angle,scale:.4},true)
    for(const leg of legs)if(leg.planted){assert.ok(Math.abs(Math.hypot(leg.knee.x-leg.hip.x,leg.knee.y-leg.hip.y)-25)<1e-6);assert.ok(Math.abs(Math.hypot(leg.toe.x-leg.knee.x,leg.toe.y-leg.knee.y)-34)<1e-6)}
  }
})
test('footstep count is consistent across 30, 60 and 120 FPS',()=>{
  const totals=[]
  for(const fps of [30,60,120]){const gait=createGlassGait();let total=0;for(let i=0;i<fps*10;i++){gait.step(1/fps,{x:200+i/fps*3,y:200,angle:-1.2,scale:.4},true);total+=gait.drain().length}totals.push(total)}
  assert.ok(Math.max(...totals)-Math.min(...totals)<=1,JSON.stringify(totals))
})
test('flight alternates powered beats and glides, with bounded independent wings',()=>{
  let powered=0,glide=0,asymmetric=0
  for(let t=0;t<8;t+=.01){const w=flightWings(t,.7);assert.ok(w.left>=.09&&w.left<=1&&w.right>=.09&&w.right<=1);if(w.powered>.9)powered++;if(w.powered<.1)glide++;if(Math.abs(w.left-w.right)>.02)asymmetric++}
  assert.ok(powered>300&&glide>60&&asymmetric>100)
})
