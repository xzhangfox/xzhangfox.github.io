'use client'
import { usePresentation } from '@/lib/presentation'
import { useLanguage } from '@/lib/i18n'

export default function PresentationPicker() {
  const { presentation, setPresentation } = usePresentation()
  const { language } = useLanguage(), zh = language === 'zh'
  return <section className="presentation-picker"><h3>{zh ? '网站风格' : 'Website style'}</h3><div className="presentation-options">
    <button type="button" aria-pressed={presentation === 'galaxy'} onClick={() => setPresentation('galaxy')} data-presentation-option="galaxy"><span className="presentation-swatch presentation-swatch-galaxy" aria-hidden="true"/><b>Galaxy</b><small>{zh ? '毛玻璃天空与项目星系' : 'Frosted sky & project galaxy'}</small></button>
    <button type="button" aria-pressed={presentation === 'depends'} onClick={() => setPresentation('depends')} data-presentation-option="depends"><span className="presentation-swatch presentation-swatch-cinema" aria-hidden="true"/><b>Depends</b><small>{zh ? '毛玻璃天空与复古场景' : 'Frosted sky & retro scenes'}</small></button>
  </div></section>
}
