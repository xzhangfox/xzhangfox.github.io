
'use client';
import {useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {Settings as Gear,CloudRain,CloudFog,Moon,Sun,Snowflake} from 'lucide-react';
import {useLanguage} from '@/lib/i18n';
import {Settings} from '../flux-ui/Settings';
import {useStoredTheme} from '../flux-ui/ThemeContext';
import {getPreferences,getServerPreferences,getObservation,getServerObservation,subscribe,startWeatherService,currentEnvironment} from '../flux-ui/ambient';
import {environmentAt,SCENE_PHASES} from '@/lib/sceneEnvironment';
import type {SceneController} from '@/lib/renderHeroScene';
import PresentationPicker from './PresentationPicker';

export default function HeroAtmosphere({controls=true}:{controls?:boolean}){
 const {language,toggleLanguage}=useLanguage(),zh=language==='zh',{theme,setTheme}=useStoredTheme();
 const prefs=useSyncExternalStore(subscribe,getPreferences,getServerPreferences),observation=useSyncExternalStore(subscribe,getObservation,getServerObservation);
 const canvas=useRef<HTMLCanvasElement>(null),engine=useRef<SceneController|null>(null);
 const [now,setNow]=useState<Date|null>(null),[open,setOpen]=useState(false),[visible,setVisible]=useState(true),[reduced,setReduced]=useState(true);
 const environment=useMemo(()=>{const date=now||new Date(0),current=now?currentEnvironment(date):{hour:0,weather:'clear' as const};return environmentAt(date,current.hour,current.weather);},[now,prefs,observation]);
 useEffect(()=>{
  if(!canvas.current)return;
  const media=matchMedia('(prefers-reduced-motion: reduce)');let saved:string|null=null;
  try{saved=localStorage.getItem('portfolio-scene-motion');}catch{}
  const quiet=saved==='reduced'||(saved!=='full'&&media.matches);document.documentElement.dataset.skyMotion=quiet?'reduced':'full';setReduced(quiet);setNow(new Date());
  let cancelled=false,sceneVisible=true;
  // The page and its CSS butterfly can paint before Three.js is downloaded and parsed.
  void import('@/lib/renderHeroScene').then(({createHeroScene})=>{
   if(cancelled||!canvas.current)return;
   const current=currentEnvironment();
   let motion=quiet;try{const value=localStorage.getItem('portfolio-scene-motion');motion=value==='reduced'||(value!=='full'&&media.matches);}catch{}
   engine.current=createHeroScene(canvas.current,environmentAt(new Date(),current.hour,current.weather),motion);
   engine.current.setVisible(sceneVisible);
  }).catch(()=>{if(!cancelled)document.documentElement.dataset.skyReady='fallback';});
  const stop=startWeatherService(),timer=setInterval(()=>setNow(new Date()),15000);
  const onVisible=()=>{if(!document.hidden)setNow(new Date());};document.addEventListener('visibilitychange',onVisible);
  const hero=document.querySelector('[data-home-hero]');
  const observer=new IntersectionObserver(([entry])=>{sceneVisible=entry.isIntersecting;setVisible(entry.isIntersecting);engine.current?.setVisible(entry.isIntersecting);document.documentElement.dataset.heroActive=String(entry.isIntersecting);if(!entry.isIntersecting)setOpen(false);});
  if(hero)observer.observe(hero);
  return()=>{cancelled=true;clearInterval(timer);stop();observer.disconnect();document.removeEventListener('visibilitychange',onVisible);engine.current?.destroy();engine.current=null;delete document.documentElement.dataset.heroActive;};
 },[]);
 useEffect(()=>{if(now){document.documentElement.dataset.skyMotion=reduced?'reduced':'full';engine.current?.update(environment,reduced);}},[environment,reduced,now]);
 useEffect(()=>{const sync=()=>{let saved=null;try{saved=localStorage.getItem('portfolio-scene-motion');}catch{}setReduced(saved==='reduced'||(saved!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches));};window.addEventListener('portfolio:motion',sync);return()=>window.removeEventListener('portfolio:motion',sync);},[]);
 const phase=SCENE_PHASES.find(p=>p.id===environment.phase)!;
 const Icon=environment.weather==='snow'||environment.weather==='frost'?Snowflake:environment.rain>.02?CloudRain:environment.fog>.3?CloudFog:environment.light.night>.6?Moon:Sun;
 const hour=String(Math.floor(environment.hour)).padStart(2,'0')+':'+String(Math.floor(environment.hour%1*60)).padStart(2,'0');
 return <><div className="hero-atmosphere" aria-hidden="true"><canvas ref={canvas} className="hero-atmosphere-canvas"/></div>
  <div className="scene-controls" hidden={!controls||!visible||!now}><button type="button" className="scene-trigger" aria-label={zh?'设置':'Settings'} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><Icon size={15} aria-hidden="true"/><span>{zh?phase.zh:phase.en}</span><span className="scene-clock">{hour}</span><Gear size={15} aria-hidden="true"/></button></div>
  {open&&<Settings app="portfolio" presentation={<PresentationPicker/>} language={language} onLanguage={next=>{if(next!==language)toggleLanguage();}} theme={theme} onTheme={setTheme} onClose={()=>setOpen(false)} description={zh?'Xi Zhang 的作品、经历与工程探索。':'Selected work, experience and engineering by Xi Zhang.'}>
   <label><input type="checkbox" checked={reduced} onChange={event=>{const value=event.target.checked;setReduced(value);try{localStorage.setItem('portfolio-scene-motion',value?'reduced':'full');}catch{}window.dispatchEvent(new Event('portfolio:motion'));}}/> {zh?'减少动态效果':'Reduce motion'}</label>
  </Settings>}
 </>;
}
