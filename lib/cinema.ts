export const CINEMA_SCENES = [
  { id: 'home', section: '[data-home-hero]', image: 'gas', en: 'Self service', zh: '旅程起点', position: '35% center', ink: '247,235,209', accent: '#a63d2b', panel: 'rgba(248,237,215,.94)', night: false, dust: '#f2d89a' },
  { id: 'about', section: '#about', image: 'garden', en: 'A summer afternoon', zh: '夏日庭院', position: '68% center', ink: '45,49,38', accent: '#97422c', panel: 'rgba(248,240,218,.94)', night: false, dust: '#e3b853' },
  { id: 'experience', section: '#experience', image: 'night-road', en: 'After hours', zh: '入夜之后', position: '72% center', ink: '247,231,201', accent: '#f0c080', panel: 'rgba(53,26,23,.93)', night: true, dust: '#f6bb7f' },
  { id: 'skills', section: '#skills', image: 'roses', en: 'In full bloom', zh: '花园笔记', position: '60% center', ink: '44,53,42', accent: '#9a3b2d', panel: 'rgba(249,239,215,.94)', night: false, dust: '#d4b461' },
  { id: 'projects', section: '#projects', image: 'grocery', en: 'The general store', zh: '项目杂货店', position: 'center', ink: '51,43,29', accent: '#9d3e2e', panel: 'rgba(249,238,210,.95)', night: false, dust: '#e3b15e' },
  { id: 'education', section: '#education', image: 'garden', en: 'Where it began', zh: '故事的起点', position: '25% center', ink: '45,49,38', accent: '#97422c', panel: 'rgba(248,240,218,.95)', night: false, dust: '#e3b853' },
  { id: 'contact', section: '#contact', image: 'finale', en: 'Until the next story', zh: '下个故事见', position: 'center', ink: '251,233,198', accent: '#f0c080', panel: 'rgba(58,22,20,.9)', night: true, dust: '#ffd59a' },
] as const
export type CinemaScene = typeof CINEMA_SCENES[number]
