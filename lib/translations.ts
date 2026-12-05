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
    eyebrow: string
    intro: string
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
    identityLabel: string
    workflow: { title: string; desc: string }[]
    roleFocus: {
      label: string
      hint: string
      roles: { id: string; label: string; title: string; summary: string; evidence: string[]; stack: string[]; experienceId: string; linkLabel: string }[]
    }
  }
  experience: {
    sectionLabel: string
    headingLine1: string
    headingGold: string
    subDesc: string
    currentBadge: string
    role: string
    detailsLabel: string
    bullets: { title: string; impact: string; desc: string }[]
  }
  skills: {
    sectionLabel: string
    headingPre: string
    headingGold: string
    subDesc: string
    categoryLabels: Record<string, string>
    categoryDescriptions: Record<string, string>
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
    items: { school: string; degree: string; field: string; description: string }[]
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
      "badge": "Full-stack Data Scientist",
      "eyebrow": "FULL-STACK DATA SCIENTIST",
      "intro": "From business questions to working systems.",
      "titles": [
        "Full-stack Data Scientist",
        "AI Engineer",
        "Data Engineer",
        "Forward Deployed Engineering"
      ],
      "description": "I build data products that connect business workflows, applied machine learning and governed AI—from the data pipeline to the interface people use.",
      "viewProjects": "View Projects",
      "getInTouch": "Get In Touch",
      "scroll": "scroll"
    },
    about: {
      "sectionLabel": "01 · About",
      "title": "Full-stack Data Scientist",
      "headingPre": "Business problems. ",
      "headingGold": "Working systems.",
      "headingMid": " ",
      "headingWhite": "Measurable results.",
      "summary": "I’m a Full-stack Data Scientist at Stout, building across data science, AI and software delivery since May 2021. My work connects manufacturing and financial workflows with optimization models, reliable data pipelines and enterprise AI tools.",
      "bioPre": "I build the path from a model to a usable product: scenario workflows, document retrieval, controlled data access, authentication, performance testing and deployment. Outside work, I independently develop the",
      "bioFlux": "Flux",
      "bioSuffix": "suite—hands-on work in multimodal AI, browser media processing and full-stack product engineering.",
      "stats": [
        {
          "value": "200+",
          "label": "Platform users",
          "sub": "Manufacturing scenario portal"
        },
        {
          "value": "84%",
          "label": "Lower cold-load p95",
          "sub": "30-user test · 65.7s → 10.2s"
        },
        {
          "value": "2021",
          "label": "At Stout since",
          "sub": "Full-time · Irvine, CA"
        }
      ],
      "identityLabel": "THE WORK, IN CONTEXT",
      "workflow": [
        {
          "title": "Understand",
          "desc": "Start with the workflow and the decision."
        },
        {
          "title": "Model",
          "desc": "Make the data, constraints and evaluation explicit."
        },
        {
          "title": "Deliver",
          "desc": "Build, measure and operate the whole product."
        }
      ],
      "roleFocus": {
        "label": "Explore by role",
        "hint": "Different lenses on the same hands-on experience.",
        "roles": [
          {
            "id": "fde",
            "label": "FDE",
            "title": "Forward Deployed Engineering",
            "summary": "Turn complex operating workflows into software that people can actually use.",
            "evidence": [
              "Built a manufacturing scenario portal used by 200+ people across supply-chain, manufacturing, finance, EE and IT teams.",
              "Connected scenario inputs, queued optimization runs and visual comparisons; added SSO and English/Japanese localization."
            ],
            "stack": [
              "Business workflows",
              "Full-stack delivery",
              "Optimization",
              "SSO"
            ],
            "experienceId": "manufacturing",
            "linkLabel": "See delivery experience"
          },
          {
            "id": "ds",
            "label": "Data Science",
            "title": "Modeling with a defensible evaluation",
            "summary": "Make assumptions visible, compare methods and communicate useful decision ranges.",
            "evidence": [
              "Benchmarked pricing models over 100 seeded evaluation runs per target asset, using RMSE and R².",
              "Built comparable-asset indices with coverage checks, aligned windows, winsorization and median aggregation."
            ],
            "stack": [
              "Model comparison",
              "Feature engineering",
              "Gurobi / MIP",
              "Financial modeling"
            ],
            "experienceId": "valuation",
            "linkLabel": "See modeling experience"
          },
          {
            "id": "de",
            "label": "Data Engineering",
            "title": "Data systems that support the product",
            "summary": "Design the storage, processing and access patterns behind a reliable user experience.",
            "evidence": [
              "Stored scenario results in Parquet partitions queried through DuckDB; separated optimizer jobs from web requests.",
              "Built document-ingestion workflows with status polling, metadata persistence and failed-index cleanup."
            ],
            "stack": [
              "DuckDB / Parquet",
              "SQL / graph data",
              "Ingestion",
              "Data quality"
            ],
            "experienceId": "performance",
            "linkLabel": "See systems experience"
          },
          {
            "id": "ai",
            "label": "AI Engineering",
            "title": "Useful AI with explicit boundaries",
            "summary": "Ground models in enterprise data, then control what they can retrieve and execute.",
            "evidence": [
              "Implemented typed MCP tools, read-only SQL and guarded Gremlin traversals with streamed responses.",
              "Built adaptive RAG with hybrid retrieval, document scoping, token budgets and long-document summarization."
            ],
            "stack": [
              "RAG / hybrid search",
              "MCP / tool calling",
              "Read-only guards",
              "Observability"
            ],
            "experienceId": "analytics",
            "linkLabel": "See AI experience"
          }
        ]
      }
    },
    experience: {
      "sectionLabel": "02 · Experience",
      "headingLine1": "Enterprise work,",
      "headingGold": "end to end.",
      "subDesc": "From manufacturing decisions and financial research to governed AI. I work across the model, the data and the product people use.",
      "currentBadge": "Current",
      "role": "Full-stack Data Scientist",
      "detailsLabel": "Approach & implementation",
      "bullets": [
        {
          "title": "A scenario portal for real operating decisions",
          "impact": "200+ users across supply-chain, manufacturing, finance, EE and IT teams.",
          "desc": "Built the self-service portal of a manufacturing cost-optimization application: scenario creation, queued optimizer runs and comparisons across 37 visualization tabs. Stored results as per-scenario Parquet partitions queried through DuckDB, with optimization builds isolated in child processes behind a FIFO queue. Extended cost calculations and integrated the workflow around a Gurobi optimization engine."
        },
        {
          "title": "Performance improvements, measured under load",
          "impact": "30-user cold-load p95: 65.7s → 10.2s. Interaction p95: 5.2s → 0.69s.",
          "desc": "Built a multi-user load-test harness and tuned Waitress connection handling against that workload. Lazy-loading Plotly reduced the visualization page load from 4,022ms to 202ms; versioned cache headers reduced builder reloads from 1,304ms to about 150ms. Also fixed an out-of-memory failure involving more than 20 million intermediate rows in the cost engine. These are workload-specific measurements, not a blanket concurrency guarantee."
        },
        {
          "title": "Governed AI access to relational and graph data",
          "impact": "Natural-language analytics with typed tools and validated read-only retrieval.",
          "desc": "Built an enterprise assistant using Azure OpenAI, MCP schema registration and Pydantic-enforced tool arguments. Grounded SQL in database metadata, applied sqlglot-based validation and blocked write operations in SQL and Gremlin workflows. Bounded the tool loop to up to five calls per interaction, streamed responses with SSE, and used Redis conversation state and Cosmos DB telemetry."
        },
        {
          "title": "Document intelligence beyond a chat interface",
          "impact": "Project-scoped ingestion and retrieval, with up to 50 files per project.",
          "desc": "Delivered upload, document Q&A and summarization workflows using Azure Functions, Azure AI Search and Cosmos DB. Combined hybrid retrieval and broad-versus-specific query routing with a context budget of up to 95K tokens. Built LangGraph map-reduce summarization, status polling, metadata persistence and failed-index cleanup, with project ownership, assigned access and a private mode for sensitive work."
        },
        {
          "title": "Reproducible valuation and pricing research",
            "impact": "100 seeded evaluation runs per target asset, across multiple model families.",
          "desc": "Trained and compared Ridge, Lasso, Decision Tree, Random Forest and SVR models across curated market and on-chain features, tracking train/test RMSE and R². Built proxy indices using coverage checks, aligned observation windows, winsorization and median aggregation. Automated scenario-based illiquidity discounts and Excel/CSV reporting to make assumptions and implied valuation ranges inspectable."
        },
        {
          "title": "The work that makes a system usable in practice",
          "impact": "Identity, localization, telemetry and deployment alongside the core models.",
          "desc": "Added Microsoft Entra ID SAML SSO and English/Japanese localization across 1,134 interface strings in the manufacturing application. Delivered Azure AD OAuth/OIDC-authenticated document workflows, per-user AI quotas, argument-level audit logs and usage dashboards. Maintained Azure DevOps CI/CD and Power BI engagement reporting as part of operating enterprise tools."
        }
      ]
    },
    skills: {
      "sectionLabel": "03 · Capabilities",
      "headingPre": "Skills,",
      "headingGold": "in context.",
      "subDesc": "A selected toolkit tied to delivered work. The emphasis is on how the pieces fit together, not the length of the list.",
      "categoryLabels": {
        "Languages": "Languages",
        "Applied AI": "Applied AI",
        "Data Science & Optimization": "Data Science & Optimization",
        "Data Engineering": "Data Engineering",
        "Product Engineering": "Product Engineering",
        "Delivery & Reliability": "Delivery & Reliability"
      },
      "categoryDescriptions": {
        "Languages": "The languages I use to connect analysis, backend logic and user interfaces.",
        "Applied AI": "Grounded retrieval, typed tools and controlled execution for enterprise workflows.",
        "Data Science & Optimization": "Compare predictive models, evaluate them honestly and encode business constraints.",
        "Data Engineering": "Organize, query and validate the data that analytical products depend on.",
        "Product Engineering": "Carry data and models into responsive, usable applications.",
        "Delivery & Reliability": "Make systems accessible, observable and maintainable after the prototype."
      }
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
      "sectionLabel": "05 · Education",
      "headingPre": "Analytical",
      "headingGold": "foundations.",
      "items": [
        {
          "school": "The George Washington University",
          "degree": "Master of Science",
          "field": "Data Science",
          "description": "Graduate project work in fraud detection, insurance-claim prediction and generative image models."
        },
        {
          "school": "University of California, San Diego",
          "degree": "Bachelor of Science",
          "field": "Economics",
          "description": "An economics foundation that informs my work on costs, valuation and business decisions."
        }
      ]
    },
    contact: {
      "sectionLabel": "Let’s Connect",
      "heading1": "Have a problem",
      "headingGold": "worth solving?",
      "description": "If you’re looking for a professional in FDE, Data Science, Data Engineering or AI Engineering, let’s talk about your workflow, your data, and what a useful solution could look like.",
      "copyLabel": "Copy email",
      "copiedLabel": "Copied!",
      "builtWith": "Built with Next.js & intention",
      "visitsLabel": "visits",
      "modal": {
        "analyticsLabel": "Portfolio Analytics",
        "title": "A little traffic report",
        "total": "Total visits",
        "today": "Today",
        "dailyAvg": "Daily average",
        "last14Days": "Last 14 days"
      }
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
      "badge": "全栈数据科学家",
      "eyebrow": "全栈数据科学家",
      "intro": "把业务问题，变成可用的系统。",
      "titles": [
        "全栈数据科学家",
        "AI 工程师",
        "数据工程师",
        "前沿部署工程"
      ],
      "description": "我把业务流程、应用机器学习和受控 AI 连接成数据产品，从底层数据管道一直做到用户真正使用的界面。",
      "viewProjects": "查看项目",
      "getInTouch": "联系我",
      "scroll": "向下探索"
    },
    about: {
      "sectionLabel": "01 · 关于我",
      "title": "全栈数据科学家",
      "headingPre": "真实业务问题。",
      "headingGold": "可用的系统。",
      "headingMid": "",
      "headingWhite": "有依据的结果。",
      "summary": "我是 Stout 的 Full-stack Data Scientist，自 2021 年 5 月起从事数据科学、AI 与软件交付工作。我将制造业和金融业务流程，与优化模型、可靠的数据管道及企业 AI 工具结合起来。",
      "bioPre": "我关注从模型到可用产品的整条路径：场景分析、文档检索、受控数据访问、身份认证、性能测试和部署。工作之外，我独立开发",
      "bioFlux": "Flux",
      "bioSuffix": "产品系列，在多模态 AI、浏览器音视频处理与全栈产品工程中持续实践。",
      "stats": [
        {
          "value": "200+",
          "label": "平台使用者",
          "sub": "制造业场景分析门户"
        },
        {
          "value": "84%",
          "label": "冷加载 p95 降幅",
          "sub": "30 人压测 · 65.7 秒 → 10.2 秒"
        },
        {
          "value": "2021",
          "label": "加入 Stout",
          "sub": "全职 · 加州尔湾"
        }
      ],
      "identityLabel": "从问题到交付",
      "workflow": [
        {
          "title": "理解业务",
          "desc": "先明确流程，以及需要支持的决策。"
        },
        {
          "title": "建模验证",
          "desc": "明确数据、约束与评估方法。"
        },
        {
          "title": "交付迭代",
          "desc": "把产品做出来，衡量表现并持续维护。"
        }
      ],
      "roleFocus": {
        "label": "按岗位查看",
        "hint": "同一组实战经历，从不同岗位的视角展开。",
        "roles": [
          {
            "id": "fde",
            "label": "FDE",
            "title": "前沿部署工程",
            "summary": "把复杂的实际业务流程，做成使用者能够真正上手的软件。",
            "evidence": [
              "开发制造业场景分析门户，供供应链、制造、财务、EE 和 IT 团队的 200 多名用户使用。",
              "贯通场景输入、优化任务排队与结果对比，并加入单点登录和英日双语界面。"
            ],
            "stack": [
              "业务流程",
              "全栈交付",
              "优化建模",
              "单点登录"
            ],
            "experienceId": "manufacturing",
            "linkLabel": "查看交付经历"
          },
          {
            "id": "ds",
            "label": "数据科学",
            "title": "建模与有依据的评估",
            "summary": "把假设讲清楚，比较不同方法，并给出支持决策的合理区间。",
            "evidence": [
              "针对每个目标资产运行 100 次随机种子评估，以 RMSE 和 R² 比较定价模型。",
              "构建可比资产指数，加入覆盖率检查、观测窗口对齐、缩尾与中位数聚合。"
            ],
            "stack": [
              "模型比较",
              "特征工程",
              "Gurobi / MIP",
              "金融建模"
            ],
            "experienceId": "valuation",
            "linkLabel": "查看建模经历"
          },
          {
            "id": "de",
            "label": "数据工程",
            "title": "支撑产品的数据系统",
            "summary": "设计存储、处理和访问方式，让数据产品有可靠的运行基础。",
            "evidence": [
              "将场景结果按 Parquet 分区保存并通过 DuckDB 查询，把优化计算与网页请求分离。",
              "构建包含状态轮询、元数据持久化与失败索引清理的文档摄取流程。"
            ],
            "stack": [
              "DuckDB / Parquet",
              "SQL 与图数据",
              "数据摄取",
              "数据质量"
            ],
            "experienceId": "performance",
            "linkLabel": "查看系统经历"
          },
          {
            "id": "ai",
            "label": "AI 工程",
            "title": "有边界的实用 AI",
            "summary": "让模型基于企业数据工作，并控制它能检索什么、执行什么。",
            "evidence": [
              "实现强类型 MCP 工具、只读 SQL 与受保护的 Gremlin 查询，并流式返回结果。",
              "构建结合混合检索、文档范围约束、token 预算和长文档摘要的自适应 RAG。"
            ],
            "stack": [
              "RAG 与混合检索",
              "MCP 与工具调用",
              "只读保护",
              "可观测性"
            ],
            "experienceId": "analytics",
            "linkLabel": "查看 AI 经历"
          }
        ]
      }
    },
    experience: {
      "sectionLabel": "02 · 工作经历",
      "headingLine1": "企业系统，",
      "headingGold": "从头做到交付。",
      "subDesc": "从制造业决策、金融研究到受控 AI，我的工作贯穿模型、数据，以及用户实际使用的产品。",
      "currentBadge": "在职",
      "role": "Full-stack Data Scientist · 全栈数据科学家",
      "detailsLabel": "展开实现方式",
      "bullets": [
        {
          "title": "支持实际业务决策的场景分析门户",
          "impact": "供供应链、制造、财务、EE 和 IT 团队的 200 多名用户使用。",
          "desc": "开发制造成本优化应用的自助场景门户，支持创建场景、排队运行优化器，以及通过 37 个可视化页签比较结果。将场景结果按 Parquet 分区保存并使用 DuckDB 查询，以 FIFO 队列和独立子进程隔离优化计算。同时扩展成本计算，并围绕 Gurobi 优化引擎贯通业务流程。"
        },
        {
          "title": "用压测验证性能改进",
          "impact": "30 人冷加载压测：p95 从 65.7 秒降至 10.2 秒；交互 p95 从 5.2 秒降至 0.69 秒。",
          "desc": "构建多用户压测工具，并针对该工作负载调整 Waitress 的连接处理。通过延迟加载 Plotly，将可视化页面加载从 4,022ms 降至 202ms；通过版本化缓存，将场景构建页重新加载从 1,304ms 降至约 150ms。还修复了成本引擎处理中间数据超过 2,000 万行时的内存不足问题。这些是特定工作负载的测量结果，并非对任意并发量的保证。"
        },
        {
          "title": "受控的关系数据与图数据 AI 查询",
          "impact": "以强类型工具和经过验证的只读检索，支持自然语言分析。",
          "desc": "使用 Azure OpenAI、MCP schema 注册与 Pydantic 参数校验构建企业助手。让 SQL 基于数据库元数据生成，通过 sqlglot 校验查询，并限制 SQL 和 Gremlin 中的写入操作。每次交互最多执行五次工具调用，通过 SSE 流式输出，使用 Redis 保存对话状态，并将遥测写入 Cosmos DB。"
        },
        {
          "title": "不止聊天界面的文档智能系统",
          "impact": "按项目隔离的摄取与检索，每个项目最多支持 50 个文件。",
          "desc": "使用 Azure Functions、Azure AI Search 和 Cosmos DB 交付上传、文档问答与摘要流程。将混合检索、宽泛／具体问题路由与最高 9.5 万 token 的上下文预算结合，构建 LangGraph map-reduce 摘要、状态轮询、元数据持久化与失败索引清理，并加入项目归属、授权访问和敏感任务私密模式。"
        },
        {
          "title": "可复现的估值与定价研究",
            "impact": "围绕多个模型，对每个目标资产进行 100 次随机种子评估。",
          "desc": "围绕精选的市场与链上特征，训练并比较 Ridge、Lasso、决策树、随机森林和 SVR，跟踪训练／测试 RMSE 与 R²。使用覆盖率检查、观测窗口对齐、缩尾与中位数聚合构建代理指数，自动生成非流动性折扣情景和 Excel／CSV 报告，使假设与隐含估值区间可检查、可追溯。"
        },
        {
          "title": "让系统真正可用的交付工作",
          "impact": "将身份认证、本地化、遥测和部署与核心模型一起交付。",
          "desc": "为制造业应用接入 Microsoft Entra ID SAML 单点登录，完成 1,134 条界面文本的英日双语本地化。交付基于 Azure AD OAuth/OIDC 的文档工作流、每用户 AI 配额、参数级审计日志与用量看板，并维护 Azure DevOps CI/CD 和 Power BI 使用分析。"
        }
      ]
    },
    skills: {
      "sectionLabel": "03 · 技术能力",
      "headingPre": "技能，",
      "headingGold": "放回实际场景。",
      "subDesc": "精选与实际交付有关的工具和方法，重点是它们如何协同解决问题。",
      "categoryLabels": {
        "Languages": "编程语言",
        "Applied AI": "应用 AI",
        "Data Science & Optimization": "数据科学与优化",
        "Data Engineering": "数据工程",
        "Product Engineering": "产品工程",
        "Delivery & Reliability": "交付与可靠性"
      },
      "categoryDescriptions": {
        "Languages": "连接分析、后端逻辑和用户界面的主要语言。",
        "Applied AI": "面向企业流程的有依据检索、强类型工具与受控执行。",
        "Data Science & Optimization": "比较预测方法，诚实评估模型，并将业务约束写进优化问题。",
        "Data Engineering": "组织、查询并校验分析产品赖以运行的数据。",
        "Product Engineering": "让数据和模型成为响应及时、可实际使用的应用。",
        "Delivery & Reliability": "让原型之后的系统具备可访问性、可观测性与可维护性。"
      }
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
      "sectionLabel": "05 · 教育背景",
      "headingPre": "分析能力的",
      "headingGold": "基础。",
      "items": [
        {
          "school": "乔治·华盛顿大学",
          "degree": "理学硕士",
          "field": "数据科学",
          "description": "研究生项目涵盖欺诈检测、保险理赔预测，以及生成式图像模型。"
        },
        {
          "school": "加州大学圣迭戈分校",
          "degree": "理学学士",
          "field": "经济学",
          "description": "经济学背景支持我对成本、估值及业务决策问题的理解。"
        }
      ]
    },
    contact: {
      "sectionLabel": "保持联系",
      "heading1": "一起解决",
      "headingGold": "值得投入的问题。",
      "description": "如果你正在寻找 FDE、数据科学、数据工程或 AI 工程的专业人士，欢迎聊聊你的业务流程、数据，以及一个真正有用的解决方案应该是什么样。",
      "copyLabel": "复制邮箱",
      "copiedLabel": "已复制",
      "builtWith": "用 Next.js 与用心构建",
      "visitsLabel": "次访问",
      "modal": {
        "analyticsLabel": "网站访问分析",
        "title": "访问概览",
        "total": "总访问量",
        "today": "今日",
        "dailyAvg": "日均",
        "last14Days": "最近 14 天"
      }
    },
  },
}
