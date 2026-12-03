import {currentEnvironment} from '../flux-ui/ambient';
export type ScenePhase = 'predawn' | 'morning' | 'day' | 'dusk' | 'night' | 'deep'
export type SceneWeather = 'auto' | 'clear' | 'mist' | 'drizzle' | 'storm' | 'snow' | 'frost'
export type RGB = readonly [number, number, number]
export const SCENE_PHASES: { id: ScenePhase; hour: number; en: string; zh: string }[] = [
  { id: 'predawn', hour: 5, en: 'Before dawn', zh: '凌晨' },
  { id: 'morning', hour: 7, en: 'Morning', zh: '清晨' },
  { id: 'day', hour: 12, en: 'Day', zh: '白天' },
  { id: 'dusk', hour: 18.5, en: 'Dusk', zh: '傍晚' },
  { id: 'night', hour: 21.5, en: 'Night', zh: '夜晚' },
  { id: 'deep', hour: 1.5, en: 'Deep night', zh: '深夜' },
]
export const WEATHER_NAMES: Record<SceneWeather, { en: string; zh: string }> = {
  snow: { en: 'Snow', zh: '下雪' }, frost: { en: 'Frost', zh: '霜冻' },
  auto: { en: 'Natural weather', zh: '自然天气' }, clear: { en: 'Clear', zh: '晴朗' },
  mist: { en: 'Mist & dew', zh: '晨雾与露水' }, drizzle: { en: 'Light rain', zh: '小雨' },
  storm: { en: 'Heavy rain', zh: '暴雨' },
}
export const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }
export const phaseAt = (hour: number): ScenePhase => {
  const h = ((hour % 24) + 24) % 24
  return h < 4 ? 'deep' : h < 6 ? 'predawn' : h < 9 ? 'morning' : h < 17 ? 'day' : h < 20 ? 'dusk' : 'night'
}
/** Kept for earlier consumers. Automatic weather no longer invents showers. */
export function rainfallAt(_timestamp: number) { return 0; }
type LightKey = { h: number; night: number; brightness: number; tint: RGB; warmth: number }
const LIGHT: LightKey[] = [
  { h: 0, night: 1, brightness: .30, tint: [23, 43, 53], warmth: 0 },
  { h: 4, night: 1, brightness: .44, tint: [53, 49, 81], warmth: .08 },
  { h: 6, night: .08, brightness: .81, tint: [157, 154, 174], warmth: .26 },
  { h: 8, night: 0, brightness: 1, tint: [255, 223, 175], warmth: .2 },
  { h: 12, night: 0, brightness: 1.04, tint: [234, 244, 255], warmth: 0 },
  { h: 16, night: 0, brightness: .98, tint: [249, 225, 187], warmth: .13 },
  { h: 18, night: .05, brightness: .79, tint: [226, 161, 120], warmth: .4 },
  { h: 20, night: .75, brightness: .44, tint: [58, 61, 99], warmth: .08 },
  { h: 22, night: 1, brightness: .30, tint: [23, 43, 53], warmth: 0 },
  { h: 24, night: 1, brightness: .30, tint: [23, 43, 53], warmth: 0 },
]
/** Warm cloud light peaks around sunset and fades before the late-night sky. */
export function sunsetAt(hour: number) {
  const h = ((hour % 24) + 24) % 24
  return smooth((h - 16.25) / 1.25) * (1 - smooth((h - 19.25) / 1.25))
}
export function lightAt(hour: number) {
  const h = ((hour % 24) + 24) % 24
  const end = LIGHT.findIndex((v, i) => i > 0 && h <= v.h)
  const b = LIGHT[Math.max(1, end)], a = LIGHT[Math.max(0, end - 1)], t = smooth((h - a.h) / (b.h - a.h))
  return {
    sunset: sunsetAt(h), night: mix(a.night, b.night, t), brightness: mix(a.brightness, b.brightness, t),
    warmth: mix(a.warmth, b.warmth, t), tint: a.tint.map((v, i) => mix(v, b.tint[i], t)) as [number, number, number],
  }
}
export interface SceneEnvironment {
  hour: number; phase: ScenePhase; weather: Exclude<SceneWeather, 'auto'>; rain: number
  fog: number; snow: number; frost: number; wetness: number; preview: boolean
  light: ReturnType<typeof lightAt>
}
export function environmentAt(date: Date, previewHour: number | null = null, weather: SceneWeather = 'auto'): SceneEnvironment {
  const hour = previewHour ?? date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600
  const actual = weather === 'auto' ? currentEnvironment(date).weather : weather
  const rain = actual === 'storm' ? .92 : actual === 'drizzle' ? .28 : 0

  const fog = actual === 'mist' ? .8 : actual === 'frost' ? .18 : 0
  return {
    hour, phase: phaseAt(hour), weather: actual,
    rain, fog, snow: actual==='snow'?.8:0, frost:actual==='frost'?.85:actual==='snow'?.2:0, wetness:rain, preview: previewHour !== null || weather !== 'auto', light: lightAt(hour),
  }
}
/** Exponential response is frame-rate independent and leaves water after rain stops. */
export function approach(current: number, target: number, seconds: number, dt: number) {
  return mix(current, target, 1 - Math.exp(-Math.max(0, dt) / seconds))
}
