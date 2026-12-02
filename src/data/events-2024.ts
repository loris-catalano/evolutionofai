import type { TimelineEvent } from '../lib/types';

export const events2024: TimelineEvent[] = [
  {
    id: 'gemini-1-5-2024',
    date: '2024-02-15',
    title: 'Gemini 1.5 Pro with 1M-token context',
    short: 'Long context becomes a competitive axis',
    category: 'closed',
    org: 'google',
    importance: 2,
    tags: ['Gemini', 'long context'],
    details:
      'Google announces a mixture-of-experts Gemini 1.5 Pro that handles up to 1 million tokens (2M later), enough for an hour of video or a full codebase. Gemini 1.5 Flash follows at I/O in May.',
    sources: [
      { label: 'Google blog', url: 'https://blog.google/technology/ai/google-gemini-next-generation-model-february-2024/', kind: 'official' },
    ],
  },
  {
    id: 'sora-2024',
    date: '2024-02-15',
    title: 'Sora preview',
    short: 'Minute-long generated video stuns the internet',
    category: 'closed',

    org: 'openai',
    importance: 2,
    tags: ['video generation'],
    details:
      'OpenAI shows a diffusion transformer that generates coherent 60-second video from text. Released publicly only in December 2024; Sora 2 with audio arrives in September 2025.',
    sources: [
      { label: 'OpenAI: Sora', url: 'https://openai.com/index/sora/', kind: 'official' },
      { label: 'Video generation models as world simulators', url: 'https://openai.com/index/video-generation-models-as-world-simulators/', kind: 'official' },
    ],
  },
  {
    id: 'claude-3-2024',
    date: '2024-03-04',
    title: 'Claude 3: Haiku, Sonnet, Opus',
    short: 'Opus is the first model to top GPT-4',
    category: 'closed',
    org: 'anthropic',
    importance: 3,
    tags: ['Claude'],
    details:
      'Anthropic\'s three-tier family introduces vision and a 200k context. Claude 3 Opus beats GPT-4 on most benchmarks, ending OpenAI\'s year-long lead and establishing the Haiku/Sonnet/Opus naming that persists to Claude 5.',
    sources: [
      { label: 'Anthropic: Claude 3 family', url: 'https://www.anthropic.com/news/claude-3-family', kind: 'official' },
      { label: 'X: @AnthropicAI', url: 'https://x.com/AnthropicAI', kind: 'x' },
    ],
  },
  {
    id: 'grok-1-open-2024',
    date: '2024-03-17',
    title: 'Grok-1 weights released',
    short: '314B MoE under Apache 2.0',
    category: 'open',
    org: 'xai',
    importance: 1,
    tags: ['Grok', 'open weights'],
    details:
      'xAI open-sources the base weights of Grok-1, at the time the largest openly available model, in the middle of Musk\'s lawsuit against OpenAI over openness.',
    sources: [{ label: 'xAI: Open release of Grok-1', url: 'https://x.ai/news/grok-os', kind: 'official' }],
  },
  {
    id: 'llama-3-2024',
    date: '2024-04-18',
    title: 'Llama 3',
    short: '8B and 70B trained on 15T tokens',
    category: 'open',
    org: 'meta',
    importance: 2,
    tags: ['Llama', 'open weights'],
    details:
      'Meta releases Llama 3 with a 128k vocabulary and far more training data than Chinchilla-optimal. Meta AI, built on it, is pushed into WhatsApp, Instagram and Facebook.',
    sources: [{ label: 'Meta AI blog', url: 'https://ai.meta.com/blog/meta-llama-3/', kind: 'official' }],
  },
  {
    id: 'gpt-4o-2024',
    date: '2024-05-13',
    title: 'GPT-4o',
    short: 'Real-time voice and vision, free for everyone',
    category: 'closed',
    org: 'openai',
    importance: 3,
    tags: ['GPT', 'multimodal', 'voice'],
    details:
      'An "omni" model that natively handles text, audio and image with ~320 ms voice latency. The demo\'s flirtatious "Sky" voice draws a complaint from Scarlett Johansson; days later Ilya Sutskever and Jan Leike leave OpenAI and the Superalignment team is dissolved.',
    sources: [
      { label: 'OpenAI: Hello GPT-4o', url: 'https://openai.com/index/hello-gpt-4o/', kind: 'official' },
      { label: 'X: @OpenAI', url: 'https://x.com/OpenAI', kind: 'x' },
    ],
  },
  {
    id: 'claude-3-5-sonnet-2024',
    date: '2024-06-20',
    title: 'Claude 3.5 Sonnet and Artifacts',
    short: 'Mid-tier model beats Opus; coding leaps',
    category: 'closed',
    org: 'anthropic',
    importance: 3,
    tags: ['Claude', 'coding'],
    details:
      'Claude 3.5 Sonnet outperforms Claude 3 Opus at Sonnet prices and becomes the developer favourite for coding. Artifacts, a side panel that renders generated code and documents, is introduced the same day.',
    sources: [
      { label: 'Anthropic: Claude 3.5 Sonnet', url: 'https://www.anthropic.com/news/claude-3-5-sonnet', kind: 'official' },
    ],
  },
  {
    id: 'llama-3-1-405b-2024',
    date: '2024-07-23',
    title: 'Llama 3.1 405B',
    short: 'First open model at GPT-4 class',
    category: 'open',
    org: 'meta',
    importance: 3,
    tags: ['Llama', 'open weights'],
    details:
      'Meta releases a 405B dense model with a 128k context, trained on 16,000 H100s. Zuckerberg\'s accompanying essay "Open Source AI Is the Path Forward" frames open weights as strategy, not charity.',
    sources: [
      { label: 'Meta AI blog', url: 'https://ai.meta.com/blog/meta-llama-3-1/', kind: 'official' },
      { label: 'Zuckerberg: Open Source AI Is the Path Forward', url: 'https://about.fb.com/news/2024/07/open-source-ai-is-the-path-forward/', kind: 'official' },
    ],
  },
  {
    id: 'eu-ai-act-2024',
    date: '2024-08-01',
    title: 'EU AI Act enters into force',
    short: 'The first comprehensive AI law',
    category: 'policy',
    org: 'government',
    importance: 2,
    tags: ['regulation'],
    details:
      'The Act classifies systems by risk and adds specific obligations for general-purpose models, phased in through 2027. Providers of the largest models must document training data and report serious incidents. A Digital Omnibus amendment, Regulation (EU) 2026/1744, adds a ban on AI systems that generate non-consensual intimate imagery and child sexual abuse material, which takes effect on 2 December 2026.',
    sources: [
      { label: 'European Commission', url: 'https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai', kind: 'official' },
      { label: 'EEAS: Council gives final green light to simplify and streamline rules', url: 'https://www.eeas.europa.eu/delegations/chile/artificial-intelligence-council-gives-final-green-light-simplify-and-streamline-rules_en', kind: 'official' },
    ],
  },
  {
    id: 'o1-2024',
    date: '2024-09-12',
    title: 'OpenAI o1: reasoning models',
    short: 'Thinking before answering, test-time compute',
    category: 'closed',
    org: 'openai',
    importance: 3,
    tags: ['reasoning', 'RL'],
    details:
      'o1-preview is trained with reinforcement learning to produce a hidden chain of thought. It scores 83% on AIME versus GPT-4o\'s 13% and opens a second scaling axis: compute spent at inference time. Every major lab ships a reasoning model within six months.',
    facts: [{ label: 'AIME 2024', value: '83% (o1) vs 13% (GPT-4o)' }],
    sources: [
      { label: 'OpenAI: Learning to reason with LLMs', url: 'https://openai.com/index/learning-to-reason-with-llms/', kind: 'official' },
    ],
  },
  {
    id: 'sb1047-veto-2024',
    date: '2024-09-29',
    title: 'California SB 1047 vetoed',
    short: 'Newsom blocks the frontier model safety bill',
    category: 'policy',
    org: 'government',
    importance: 1,
    tags: ['regulation'],
    details:
      'After a bitter fight between safety advocates and much of Silicon Valley, Governor Newsom vetoes the bill that would have imposed liability and shutdown requirements on developers of models above $100M in training cost. A narrower SB 53 passes in 2025.',
    sources: [
      { label: 'Governor\'s veto message', url: 'https://www.gov.ca.gov/wp-content/uploads/2024/09/SB-1047-Veto-Message.pdf', kind: 'official' },
    ],
  },
  {
    id: 'nobel-2024',
    date: '2024-10-08',
    title: 'Nobel Prizes for AI pioneers',
    short: 'Hinton & Hopfield (Physics), Hassabis & Jumper (Chemistry)',
    category: 'research',
    org: 'academia',
    importance: 2,
    tags: ['awards'],
    details:
      'The Physics prize honours the foundations of neural networks; the Chemistry prize, announced the following day, honours AlphaFold. Hinton uses his platform to warn about AI risk.',
    sources: [
      { label: 'Nobel Prize in Physics 2024', url: 'https://www.nobelprize.org/prizes/physics/2024/summary/', kind: 'official' },
      { label: 'Nobel Prize in Chemistry 2024', url: 'https://www.nobelprize.org/prizes/chemistry/2024/summary/', kind: 'official' },
    ],
  },
  {
    id: 'computer-use-2024',
    date: '2024-10-22',
    title: 'Claude computer use',
    short: 'A model that moves your cursor',
    category: 'closed',
    org: 'anthropic',
    importance: 2,
    tags: ['Claude', 'agents'],
    details:
      'The upgraded Claude 3.5 Sonnet can look at a screen, click and type, the first general computer-use API from a frontier lab. Claude 3.5 Haiku ships alongside it.',
    sources: [
      { label: 'Anthropic announcement', url: 'https://www.anthropic.com/news/3-5-models-and-computer-use', kind: 'official' },
    ],
  },
  {
    id: 'mcp-2024',
    date: '2024-11-25',
    title: 'Model Context Protocol',
    short: 'An open standard for connecting models to tools',
    category: 'open',
    org: 'anthropic',
    importance: 2,
    tags: ['agents', 'standards'],
    details:
      'Anthropic open-sources MCP, a protocol for exposing tools and data to assistants. OpenAI, Google and Microsoft adopt it in 2025 and it becomes the plumbing of the agent ecosystem, passing 97M installs by March 2026.',
    sources: [
      { label: 'Anthropic: Introducing MCP', url: 'https://www.anthropic.com/news/model-context-protocol', kind: 'official' },
      { label: 'modelcontextprotocol.io', url: 'https://modelcontextprotocol.io/', kind: 'official' },
    ],
  },
  {
    id: 'gemini-2-2024',
    date: '2024-12-11',
    title: 'Gemini 2.0 Flash and the "agentic era"',
    short: 'Project Astra, Mariner, native tool use',
    category: 'closed',
    org: 'google',
    importance: 2,
    tags: ['Gemini', 'agents'],
    details:
      'Google introduces Gemini 2.0 Flash with native image and audio output and showcases agent prototypes: Astra (universal assistant), Mariner (browser) and Jules (coding). Gemini 2.0 Flash Thinking, its first reasoning model, follows within days.',
    sources: [
      { label: 'Google blog', url: 'https://blog.google/technology/google-deepmind/google-gemini-ai-update-december-2024/', kind: 'official' },
    ],
  },
  {
    id: 'o3-arc-2024',
    date: '2024-12-20',
    title: 'o3 scores 87.5% on ARC-AGI',
    short: '"12 days of OpenAI" ends with a reasoning leap',
    category: 'closed',
    org: 'openai',
    importance: 2,
    tags: ['reasoning', 'benchmarks'],
    details:
      'OpenAI previews o3, which reaches 75.7% on ARC-AGI\'s semi-private set at standard compute and 87.5% at high compute, plus 25% on FrontierMath. Public release comes in April 2025.',
    sources: [
      { label: 'ARC Prize analysis', url: 'https://arcprize.org/blog/oai-o3-pub-breakthrough', kind: 'official' },
      { label: 'OpenAI: 12 days', url: 'https://openai.com/12-days/', kind: 'official' },
    ],
  },
  {
    id: 'deepseek-v3-2024',
    date: '2024-12-26',
    title: 'DeepSeek-V3',
    short: '671B MoE trained for ~$5.6M',
    category: 'open',
    org: 'deepseek',
    importance: 3,
    tags: ['open weights', 'China', 'efficiency'],
    details:
      'The Hangzhou lab releases a 671B-parameter (37B active) model matching GPT-4o and Claude 3.5 Sonnet, reporting a training cost of 2.8M H800 GPU-hours. The efficiency numbers foreshadow the January market shock.',
    facts: [
      { label: 'Parameters', value: '671B total / 37B active' },
      { label: 'Reported training cost', value: '$5.576M' },
    ],
    sources: [
      { label: 'Technical report', url: 'https://arxiv.org/abs/2412.19437', kind: 'paper' },
      { label: 'GitHub', url: 'https://github.com/deepseek-ai/DeepSeek-V3', kind: 'code' },
    ],
  },
];
