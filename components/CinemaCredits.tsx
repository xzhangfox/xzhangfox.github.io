'use client'

import { useLanguage } from '@/lib/i18n'
import { usePresentation } from '@/lib/presentation'

export default function CinemaCredits() {
  const { language } = useLanguage()
  const { presentation } = usePresentation()
  if (presentation !== 'cinema') return null
  const zh = language === 'zh'
  return <aside className="cinema-credits" data-visual-credits aria-label={zh ? '视觉灵感与素材说明' : 'Visual inspiration and credits'}>
    <p>{zh ? 'Cinema 视觉灵感：' : 'Cinema visual inspiration: '}<a href="https://www.youtube.com/watch?v=ftDNJhhJ22k" target="_blank" rel="noopener noreferrer">XG — DEPENDS <span aria-hidden="true">↗</span></a></p>
    <details>
      <summary>{zh ? '素材与权利说明' : 'Visual credits & rights'}</summary>
      <p>{zh ? '场景构图与色彩参考 XG《DEPENDS》音乐录影带。本站场景与商品图像借助 AI 生成，交互设计与前端实现为本站制作；网页素材未包含原 MV 截图、视频、音乐或艺人肖像。' : 'Scene composition and color draw inspiration from XG’s DEPENDS music video. Scene and product imagery was generated with AI for this portfolio; the interaction design and frontend implementation were made for this site. No MV stills, footage, music or artist likenesses are included as site assets.'}</p>
      <p>{zh ? '本站为独立作品集，与 XG、XGALX 及原 MV 制作方无隶属、合作或官方背书关系。原 MV 及相关内容的权利归相应权利人所有。本说明为来源致谢，不代表已获得原作品的使用授权。' : 'This independent portfolio is not affiliated with or endorsed by XG, XGALX or the music video’s creators. Rights in the original music video and related material remain with their respective owners. This credit acknowledges the reference; it does not claim permission to use the original work.'}</p>
    </details>
  </aside>
}
