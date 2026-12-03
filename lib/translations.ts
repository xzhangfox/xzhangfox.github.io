export type Language = 'en' | 'zh'

export interface Dict {
  nav: {
    name: string
    about: string
    experience: string
    projects: string
    contact: string
    resume: string
    langToggle: string
  }
  hero: {
    badge: string
    titles: string[]
    description: string
    viewProjects: string
    getInTouch: string
    scroll: string
  }
  about: {
    sectionLabel: string
    title: string
    headingPre: string
    headingGold: string
    headingMid: string
    headingWhite: string
    summary: string
    bioPre: string
    bioFlux: string
    bioSuffix: string
    stats: { value: string; label: string; sub: string }[]
  }
  experience: {
    sectionLabel: string
    headingLine1: string
    headingGold: string
    subDesc: string
    currentBadge: string
    role: string
    bullets: { title: string; desc: string }[]
  }
  skills: {
    sectionLabel: string
    headingPre: string
    headingGold: string
    subDesc: string
    categoryLabels: Record<string, string>
  }
  projects: {
    sectionLabel: string
    headingPre: string
    headingGold: string
    headingPost: string
    subDesc: string
    liveBadgeOverview: string
    liveBadgeEntered: string
    hudLabel: string
    galleryView: string
    backToGalaxy: string
    liveBadgeGallery: string
    comingSoon: string
    moreSoonTitle: string
    moreSoonDesc: string
    items: { subtitle: string; description: string; highlights: string[] }[]
  }
  education: {
    sectionLabel: string
    headingPre: string
    headingGold: string
    items: { school: string; degree: string; field: string }[]
  }
  contact: {
    sectionLabel: string
    heading1: string
    headingGold: string
    description: string
    copyLabel: string
    copiedLabel: string
    builtWith: string
    visitsLabel: string
    modal: {
      analyticsLabel: string
      title: string
      total: string
      today: string
      dailyAvg: string
      last14Days: string
    }
  }
}

export const translations: Record<Language, Dict> = {
  en: {
    nav: {
      name: 'Xi Zhang',
      about: 'About',
      experience: 'Experience',
      projects: 'Projects',
      contact: 'Contact',
      resume: 'Resume',
      langToggle: '中文',
    },
    hero: {
      badge: 'Irvine, CA · Available for opportunities',
      titles: ['AI Engineer', 'LLM Systems Engineer', 'Full-Stack AI Builder', 'AI Engineer'],
      description:
        'Building AI systems that bridge intelligence with enterprise-grade platforms — from RAG pipelines to full-stack products that scale.',
      viewProjects: 'View Projects',
      getInTouch: 'Get In Touch',
      scroll: 'scroll',
    },
    about: {
      sectionLabel: '01 · About',
      title: 'AI Engineer',
      headingPre: 'Where ',
      headingGold: 'artificial intelligence',
      headingMid: ' meets ',
      headingWhite: 'scalable engineering.',
      summary:
        'I architect AI systems that turn raw data into intelligence — from LLM orchestration and RAG pipelines to full-stack platforms that scale. 5+ years building at the intersection of machine learning and product engineering.',
      bioPre:
        "At Stout, I've architected enterprise AI platforms that process thousands of governed LLM interactions daily — blending RAG pipelines, graph databases, and full-stack delivery. Outside of work, I ship the",
      bioFlux: 'Flux',
      bioSuffix:
        'product suite: AI-powered platforms spanning career intelligence, financial management, metabolic tracking, Bazi/Ziwei astrology, and market bubble monitoring.',
      stats: [
        { value: '5+', label: 'Years Experience', sub: 'at Stout' },
        { value: '5', label: 'AI Platforms', sub: 'Built & Shipped' },
        { value: '95K', label: 'Token Context Budget', sub: 'production RAG' },
      ],
    },
    experience: {
      sectionLabel: '02 · Experience',
      headingLine1: 'Professional',
      headingGold: 'Experience',
      subDesc:
        '5+ years of enterprise AI development, data science, and full-stack engineering in fast-moving, high-impact environments.',
      currentBadge: 'Current',
      role: 'Associate, Digital & Data Analyst',
      bullets: [
        {
          title: 'Enterprise AI Analytics Platform',
          desc: 'Architected LLM orchestration with schema-grounded NL-to-SQL pipeline and Cosmos Gremlin graph queries, processing up to 5 governed tool calls per interaction.',
        },
        {
          title: 'Document Intelligence & RAG',
          desc: 'Engineered adaptive RAG platform with dynamic query routing and 95K token context budgeting. Built LangGraph map-reduce summarization managing 25K-token chunks.',
        },
        {
          title: 'Scenario Optimization Platform',
          desc: 'Full-stack application (Flask, JavaScript, SQL Server) reducing manual orchestration across a 9-step pipeline with integrated OpenAI function-calling and RAG.',
        },
        {
          title: 'Data Pipelines & Infrastructure',
          desc: 'Azure Functions ingestion supporting 50+ files/project. Concurrent app scaled to 100 Waitress threads, authenticated via Azure AD OAuth/OpenID Connect.',
        },
        {
          title: 'Valuation & Pricing Research',
          desc: 'Automated digital-asset valuation workflow with multi-model pricing (Random Forest, SVR, Ridge/Lasso) delivering scenario-based financial models.',
        },
        {
          title: 'Business Intelligence & Telemetry',
          desc: 'Power BI Prompt Intelligence Dashboard tracking engagement and funnel conversions. CI/CD pipelines via Azure DevOps with comprehensive exception handling.',
        },
      ],
    },
    skills: {
      sectionLabel: '03 · Technical Skills',
      headingPre: 'Tech',
      headingGold: 'Stack',
      subDesc: 'A deep toolkit spanning AI/ML research, production systems, full-stack development, and cloud infrastructure.',
      categoryLabels: {
        Languages: 'Languages',
        'AI & Machine Learning': 'AI & Machine Learning',
        'Full-Stack & Backend': 'Full-Stack & Backend',
        'Data & Databases': 'Data & Databases',
        'Cloud & Infrastructure': 'Cloud & Infrastructure',
      },
    },
    projects: {
      sectionLabel: '04 · Projects',
      headingPre: 'The',
      headingGold: 'Flux',
      headingPost: ' Galaxy',
      subDesc:
        'AI-powered platforms built from scratch — each solving a different domain with the same design language and engineering standard.',
      liveBadgeOverview: 'Click a planet icon to explore',
      liveBadgeEntered: 'Click a craft or badge for details',
      hudLabel: 'Project Intel',
      galleryView: 'Spread out every project',
      backToGalaxy: 'Back to the galaxy',
      liveBadgeGallery: 'Click a card for details',
      comingSoon: 'Coming soon',
      moreSoonTitle: 'More in the works',
      moreSoonDesc: 'New builds land here as they ship.',
      items: [
        {
          subtitle: 'AI Dietary & Metabolic Tracker',
          description:
            'Snap a meal and Flux Vision boxes every food on the plate with its calories and macros: adjust the portions, log it in one tap, or share the annotated photo. Dr. Flux, an AI nutritionist, answers from your live targets and the published research, and logs a meal from one sentence. Pick a goal, a diet method and a cycle, and Flux builds the whole plan: every day’s targets, training and meals on one calendar.',
          highlights: ['Food detection with bounding boxes, shareable as one photo', 'An AI nutritionist that cites the research and knows your day', 'A full diet plan from a goal, a method and a cycle'],
        },
        {
          subtitle: 'Bazi & Ziwei Astrology Engine',
          description:
            'Six reading systems — Bazi, Ziwei, Tarot, Face Reading, Human Design, and a three-lens Affinity Reading — all running on deterministic Chinese-astrology math (real planetary positions, not LLM guesses), with a live 3D star chart and “The Chartkeeper,” an AI that reads your actual computed chart. Invite a friend to a blind, 60-second Mirror Draw before it scores your compatibility.',
          highlights: ['Six reading systems on one real-time 3D star chart', 'Deterministic Bazi + Ziwei — real astronomy, not AI guesses', 'Two-person Mirror Draw before your Affinity Reading'],
        },
        {
          subtitle: 'AI Career Intelligence Platform',
          description:
            'An AI career agent that knows your whole record (profile, applications and market fit) tells you which jobs to chase today and how to pitch yourself. Astro’s daily list arrives ranked by match; every job gets its own résumé, cover letter and ready answers, and the Flux Autofill extension fills in the application. Each résumé mirrors the posting’s keywords using only your true facts, and is checked against the job with a match score, its gaps and fixes.',
          highlights: ['An AI career agent that plans your search from your real record', 'A daily apply queue: ranked jobs, ready answers, autofill', 'A résumé and cover letter per job, scored against the posting'],
        },
        {
          subtitle: 'AI Financial Management Platform',
          description:
            'Snap a receipt and Gemini Flash itemizes it straight into your ledger — no manual entry. A resource-allocation donut and a velocity trend chart track spend in real time, a full calendar heat-maps every day’s total, and a Google Search-grounded feed keeps market data current to the second.',
          highlights: ['Receipt photo to itemized ledger, zero typing', 'Real-time resource-allocation and velocity charts', 'Google Search-grounded, sub-second market data'],
        },
        {
          subtitle: 'AI Bubble Monitor',
          description:
            'A composite bubble-score gauge distills 7 percentile-ranked indicators across the Dalio, Shiller, and Minsky frameworks into one daily read — zero lookahead, fully automated, with an interactive trailing-history chart showing exactly how today’s score got there.',
          highlights: ['7 indicators, 3 frameworks, one daily score', 'Zero-lookahead scoring — no hindsight bias', 'Fully automated, self-updating pipeline'],
        },
        {
          subtitle: 'A JRPG of Light and Shadow',
          description: 'In a world woven from light and shadow, explore the many stories hidden within.',
          highlights: [],
        },
        {
          subtitle: 'AI Photo Retouching Studio',
          description:
            'A beauty camera that runs entirely in the browser. MediaPipe’s 478-point face mesh drives frequency-separation skin smoothing and 3D relighting, 26 face-shape controls built as bounded local mesh transforms (so even ±100 stays natural), one-tap Looks like Baby Face and Chiseled, face-tracked 3D AR effects — shell-rendered fur ears, face-conforming masks and modeled eyewear lit by light estimated from the photo — and stickers, emoji and text on the finished photo — live or on a still, every pixel processed on-device.',
          highlights: ['26 shape controls that stay natural even at the extremes', 'Looks, AR effects and stickers previewed on your own face', 'Fully on-device — nothing is ever uploaded'],
        },
        {
          subtitle: 'AI Meeting Minutes & Q&A',
          description:
            'Record a meeting or upload a recording and get back who said what. Audio is encoded to compact MP3 on-device, then transcribed in a single Gemini pass that separates speakers, timestamps every turn and keeps the original language. Minutes, action items and a chat assistant all run on the text transcript, so a meeting is paid for once, and every answer cites the moment it came from.',
          highlights: ['Speaker diarization with one-tap renaming', 'Minutes, decisions and action items with owners', 'AI Q&A with clickable timestamp citations'],
        },
        {
          subtitle: 'AI Trending-Topic Board',
          description:
            'A free topic desk for a creator team covering China and Chinese students abroad. Every hour it collects the live charts from Weibo, Douyin, Bilibili, Zhihu, Baidu, Toutiao, X, Google Trends, Hacker News and tech news, and merges the same story across platforms without spending a token. Each midnight Gemini picks the 25 topics most worth making, with fit scores and angles. Dig In researches any topic across the last 30 days, ranks every source by relevance, recency and engagement, and returns the timeline, viewpoints and controversy with numbered citations. A shared board collects the picks and reads topics out of screenshots, all under a hard token budget.',
          highlights: ['11 live charts merged hourly, no tokens spent', '30-day research with cited sources on any topic', 'Shared board, screenshot import and a hard token cap'],
        },
      ],
    },
    education: {
      sectionLabel: '05 · Education',
      headingPre: 'Academic',
      headingGold: 'Background',
      items: [
        { school: 'The George Washington University', degree: 'Master of Science', field: 'Data Science' },
        { school: 'University of California, San Diego', degree: 'Bachelor of Science', field: 'Economics' },
      ],
    },
    contact: {
      sectionLabel: '06 · Contact',
      heading1: "Let's",
      headingGold: 'Connect',
      description: 'Open to new opportunities, collaborations, and interesting conversations about AI, data, and products.',
      copyLabel: 'Copy',
      copiedLabel: '✓ Copied!',
      builtWith: 'Built with Next.js',
      visitsLabel: 'Visits',
      modal: {
        analyticsLabel: 'Analytics',
        title: 'Visit History',
        total: 'Total',
        today: 'Today',
        dailyAvg: 'Daily avg',
        last14Days: 'Last 14 days',
      },
    },
  },
  zh: {
    nav: {
      name: '张汐',
      about: '关于',
      experience: '工作经历',
      projects: '项目作品',
      contact: '联系方式',
      resume: '简历',
      langToggle: 'EN',
    },
    hero: {
      badge: '美国尔湾 · 欢迎交流合作机会',
      titles: ['AI 工程师', 'LLM 系统工程师', '全栈 AI 开发者', 'AI 工程师'],
      description: '构建连接智能与企业级平台的 AI 系统 —— 从 RAG 检索增强管道到可扩展的全栈产品。',
      viewProjects: '查看项目',
      getInTouch: '联系我',
      scroll: '下滑',
    },
    about: {
      sectionLabel: '01 · 关于我',
      title: 'AI 工程师',
      headingPre: '',
      headingGold: '人工智能',
      headingMid: ' 与 ',
      headingWhite: '可扩展工程的完美结合。',
      summary:
        '我设计能将原始数据转化为智能的 AI 系统 —— 从大语言模型编排、RAG 检索增强管道，到可扩展的全栈平台。5 年多以来，一直在机器学习与产品工程的交汇处构建产品。',
      bioPre: '在 Stout，我构建了每天处理数千次受管控 LLM 交互的企业级 AI 平台 —— 融合 RAG 管道、图数据库与全栈交付。工作之外，我打造了',
      bioFlux: 'Flux',
      bioSuffix: '产品套件：涵盖职业发展、财务管理、代谢追踪、八字紫微命理与市场泡沫监测的 AI 平台。',
      stats: [
        { value: '5+', label: '工作年限', sub: '就职于 Stout' },
        { value: '5', label: 'AI 平台', sub: '已构建并上线' },
        { value: '9.5万', label: 'Token 上下文预算', sub: '生产级 RAG' },
      ],
    },
    experience: {
      sectionLabel: '02 · 工作经历',
      headingLine1: '职业',
      headingGold: '经历',
      subDesc: '5 年多企业级 AI 开发、数据科学与全栈工程经验，深耕高速迭代、高影响力的团队环境。',
      currentBadge: '在职',
      role: '助理，数字与数据分析师',
      bullets: [
        {
          title: '企业级 AI 分析平台',
          desc: '设计基于 Schema 约束的自然语言转 SQL 管道与 Cosmos Gremlin 图查询的 LLM 编排架构，单次交互最多处理 5 次受管控的工具调用。',
        },
        {
          title: '文档智能与 RAG',
          desc: '构建具备动态查询路由与 9.5 万 token 上下文预算管理的自适应 RAG 平台，并开发基于 LangGraph 的 Map-Reduce 摘要系统，处理 2.5 万 token 的文本分块。',
        },
        {
          title: '场景优化平台',
          desc: '基于 Flask、JavaScript、SQL Server 的全栈应用，集成 OpenAI Function Calling 与 RAG，减少 9 步流程中的人工协调工作。',
        },
        {
          title: '数据管道与基础设施',
          desc: '基于 Azure Functions 的数据摄取系统，支持每个项目 50+ 文件；应用并发扩展至 100 个 Waitress 线程，并通过 Azure AD OAuth / OpenID Connect 完成身份认证。',
        },
        {
          title: '估值与定价研究',
          desc: '自动化数字资产估值流程，结合随机森林、SVR、岭回归/Lasso 等多模型定价方法，交付基于场景的财务模型。',
        },
        {
          title: '商业智能与遥测',
          desc: '构建 Power BI Prompt Intelligence 仪表盘，追踪用户参与度与转化漏斗；通过 Azure DevOps 搭建 CI/CD 流水线，并完善异常处理机制。',
        },
      ],
    },
    skills: {
      sectionLabel: '03 · 技术技能',
      headingPre: '技术',
      headingGold: '栈',
      subDesc: '涵盖 AI/ML 研究、生产系统、全栈开发与云基础设施的深厚技术工具箱。',
      categoryLabels: {
        Languages: '编程语言',
        'AI & Machine Learning': 'AI 与机器学习',
        'Full-Stack & Backend': '全栈与后端',
        'Data & Databases': '数据与数据库',
        'Cloud & Infrastructure': '云与基础设施',
      },
    },
    projects: {
      sectionLabel: '04 · 项目作品',
      headingPre: '',
      headingGold: 'Flux',
      headingPost: ' 星系',
      subDesc: '从零构建的 AI 驱动平台 —— 各自解决不同领域的问题，却共享同一套设计语言与工程标准。',
      liveBadgeOverview: '点击星球图标开始探索',
      liveBadgeEntered: '点击飞行器或图标查看详情',
      hudLabel: '项目情报',
      galleryView: '铺开所有项目',
      backToGalaxy: '返回星系',
      liveBadgeGallery: '点击卡片查看详情',
      comingSoon: '即将上线',
      moreSoonTitle: '更多项目开发中',
      moreSoonDesc: '新项目上线后会陆续加入这里。',
      items: [
        {
          subtitle: 'AI 饮食与代谢追踪应用',
          description:
            '拍下一餐，Flux Vision 就为盘中每样食物画出识别框，标上热量和三大营养素；调好份量一键记录，或把带标注的照片直接分享出去。AI 营养师 Dr. Flux 结合你的实时目标和已发表的研究作答，一句话就能帮你记下一餐。选好目标、饮食方法和周期，Flux 会生成完整的饮食计划：每一天的目标、训练和餐食都排在同一张日历上。',
          highlights: ['食物识别框 + 营养标注，一张图即可分享', '引用研究、了解你当天情况的 AI 营养师', '目标、方法、周期，三步生成完整饮食计划'],
        },
        {
          subtitle: '八字与紫微命理引擎',
          description:
            '八字、紫微、塔罗、面相、人类图，外加融合八字+星座+MBTI 三重视角的缘分分析 —— 六套命理系统运行在确定性的中式命理演算之上（基于真实天文历法，而非 AI 瞎猜），搭配实时 3D 星图和会读取你真实命盘数据的 AI 助手"玄机子"。想看缘分分析前，还能先和好友玩一局盲画 60 秒的「镜像共绘」小游戏。',
          highlights: ['六套命理系统，一张实时 3D 星图', '确定性八字 + 紫微排盘 —— 真天文历法而非 AI 猜测', '缘分分析前先来一局双人镜像共绘'],
        },
        {
          subtitle: 'AI 求职智能平台',
          description:
            'AI 职业规划师了解你的全部履历——个人资料、投递记录和市场匹配度——告诉你今天先投哪些职位、怎样介绍自己。Astro 的每日职位清单按匹配度排好序；每个职位都有专属的简历、求职信和现成的申请问答，Flux Autofill 插件替你填好申请表。每份简历只用你的真实经历去对应职位描述的关键词，并与职位逐项比对，给出匹配分、差距和改进建议。',
          highlights: ['基于真实履历规划求职的 AI 职业规划师', '每日投递清单：排序职位、现成问答、自动填表', '每个职位一份简历和求职信，并按职位要求评分'],
        },
        {
          subtitle: 'AI 财务管理平台',
          description:
            '拍一张收据，Gemini Flash 直接把它拆解记入账本 —— 无需手动录入。资源分配环形图和资金流速曲线实时追踪支出，完整日历以热力图形式展示每日总额，基于 Google 搜索实时校准的市场数据精确到秒。',
          highlights: ['收据拍照秒变账本条目，零手动录入', '实时资源分配环形图 + 流速曲线', 'Google 搜索实时校准的秒级市场数据'],
        },
        {
          subtitle: 'AI 泡沫监测仪',
          description:
            '一个复合泡沫评分仪表盘，把达里欧、席勒与明斯基三套框架下的 7 项百分位指标浓缩成每日一个分数 —— 零前瞻偏差，全自动运行，配合可交互的历史走势图，清楚展示今天的分数是如何算出来的。',
          highlights: ['7 项指标、3 套框架，浓缩成每日一个分数', '零前瞻评分 —— 杜绝事后诸葛亮', '全自动、自我更新的数据流水线'],
        },
        {
          subtitle: '光与暗的 RPG',
          description: '在光与暗交织的世界里，探索一个个不同的故事。',
          highlights: [],
        },
        {
          subtitle: 'AI 智能修图工作室',
          description:
            '完全在浏览器中运行的美颜相机。MediaPipe 478 点人脸网格驱动频率分离磨皮与 3D 补光；26 项五官微调以有界的局部网格变换实现，拉到 ±100 依然自然；一键风格模板如幼态、硬朗；人脸追踪 3D 特效 —— 毛绒质感的立体耳朵、贴合脸型建模的面具与真实镜框眼镜，光影取自照片本身；成片还能加贴纸、表情和文字 —— 实时拍摄或单张照片皆可，所有像素都在本地处理。',
          highlights: ['26 项五官微调，拉到极限依然自然', '风格模板、AR 特效与贴纸，都在你脸上实时预览', '全程本地处理，照片从不上传'],
        },
        {
          subtitle: 'AI 会议纪要与问答',
          description:
            '现场录音或上传录音文件，即可得到“谁说了什么”。音频在本地编码为小巧的 MP3，再由 Gemini 一次完成转写：区分发言人、为每段发言打上时间戳，并保留原始语言。会议纪要、待办事项和 AI 助手都基于文字稿运行，每场会议只需付费处理一次音频；助手的每个回答都会标注出处时间点。',
          highlights: ['自动区分发言人，一键重命名', '会议纪要、决策与带负责人的待办事项', 'AI 问答，引用可点击跳转的时间戳'],
        },
        {
          subtitle: 'AI 热点选题板',
          description:
            '为面向国内与海外留学生的自媒体团队打造的免费选题台。每小时抓取微博、抖音、B 站、知乎、百度、头条、X、Google Trends、Hacker News 和科技资讯的实时榜单，不花一个 token 就把各平台上的同一件事合并起来；每天零点由 Gemini 挑出最值得做的 25 个选题，附适配度和切入角度。“深挖”可以对任意选题研究最近 30 天的讨论，按相关性、时效和互动给每条来源打分，整理出时间线、主要观点和争议点，并逐条标注引用。共享选题板一键收集选题，还能从截图里读出选题，全程受 token 上限约束。',
          highlights: ['11 个实时榜单每小时合并，不花 token', '任意选题一键深挖 30 天，结论附引用', '共享选题板、截图导入与硬性 token 上限'],
        },
      ],
    },
    education: {
      sectionLabel: '05 · 教育背景',
      headingPre: '学术',
      headingGold: '背景',
      items: [
        { school: '乔治·华盛顿大学', degree: '理学硕士', field: '数据科学' },
        { school: '加州大学圣地亚哥分校', degree: '理学学士', field: '经济学' },
      ],
    },
    contact: {
      sectionLabel: '06 · 联系方式',
      heading1: '让我们',
      headingGold: '联系',
      description: '欢迎新的工作机会、合作，以及关于 AI、数据与产品的有趣交流。',
      copyLabel: '复制',
      copiedLabel: '✓ 已复制!',
      builtWith: '基于 Next.js 构建',
      visitsLabel: '访问量',
      modal: {
        analyticsLabel: '访问分析',
        title: '访问记录',
        total: '总访问量',
        today: '今日',
        dailyAvg: '日均',
        last14Days: '最近 14 天',
      },
    },
  },
}
