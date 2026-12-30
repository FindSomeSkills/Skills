// 「现在是不是五折」页面的文案。
// 只回答一个问题，不劝人什么时候干活、不预测、不提倒计时。

export const OFFPK = {
  en: {
    title: 'Is DeepSeek half price right now',
    desc: 'Peak or off-peak, answered for right now. Off-peak costs half of peak: weekdays 09:00-12:00 and 14:00-18:00 Beijing time are peak, everything else including weekends and Chinese public holidays is off-peak.',
    h1: 'Is DeepSeek half price right now',
    status: 'Live · checked against the official price page',
    lede: 'Off-peak tokens cost half of peak. Peak is Monday to Friday, 09:00–12:00 and 14:00–18:00 Beijing time, excluding Chinese public holidays. Every other hour, and the whole of every weekend and public holiday, is off-peak.',
    answerYes: 'Yes — half price',
    answerNo: 'No — full price',
    subPeak: 'Inside a peak window on a working day.',
    subWeekend: 'Weekend: the whole day is off-peak.',
    subHoliday: 'Chinese public holiday: the whole day is off-peak.',
    subOutside: 'Outside the peak windows on a working day.',
    subUnknown: 'This date is outside the holiday calendar on this page. Check the official page before trusting the answer.',
    nowLabel: 'Your time',
    utcLabel: 'UTC',
    refresh: 'The clock on this page ticks itself. Nothing is fetched; the rule is compiled into the page.',
    ruleH: 'The rule, in full',
    ruleP: 'Two windows on weekdays, everything else off-peak. Both official pages describe the same thing — one in Beijing time, one in UTC.',
    tableHead: ['When', 'Beijing time (UTC+8)', 'UTC', 'Price'],
    rows: [
      ['Monday to Friday', '09:00–12:00', '01:00–04:00', 'Peak'],
      ['Monday to Friday', '14:00–18:00', '06:00–10:00', 'Peak'],
      ['Monday to Friday, other hours', '18:00–24:00, 00:00–09:00', '10:00–24:00, 00:00–01:00', 'Half price'],
      ['Saturday and Sunday', 'all day', 'all day', 'Half price'],
      ['Chinese public holidays', 'all day', 'all day', 'Half price'],
    ],
    priceH: 'What half price means',
    priceP: 'Half applies to model tokens: cached input, uncached input and output all drop by half. The speech APIs have a separate limited-time discount that has nothing to do with the clock, and search or fetch is billed per call — neither is affected by the window. Checked 2026-12-30: deepseek-flash still serves DeepSeek-V4.1-Flash-1214, with the same call name and the same prices.',
    priceTable: [
      ['deepseek-flash cached input', '0.02', '0.04'],
      ['deepseek-flash uncached input', '1', '2'],
      ['deepseek-flash output', '4', '8'],
      ['deepseek-v4-pro cached input', '0.15', '0.30'],
      ['deepseek-v4-pro uncached input', '4.5', '9.0'],
      ['deepseek-v4-pro output', '13.5', '27.0'],
    ],
    priceUnit: 'CNY per million tokens',
    scriptH: 'For scripts and other tools',
    scriptP: 'The rule is published as JSON so anything else can answer the same question without scraping this page. It carries the schedule, the holiday calendar and the date it was checked — compute the answer yourself, do not cache the answer.',
    scriptCode: `const rule = await (await fetch('https://www.dshtoolbox.com/tools/offpeak/rule.json')).json();
const at = new Date();
const m = at.getUTCHours() * 60 + at.getUTCMinutes();
const day = at.getUTCDay();
const md = at.toISOString().slice(5, 10);
const holiday = (rule.holidays[at.getUTCFullYear()] || []).includes(md);
const peak = !holiday && day !== 0 && day !== 6
  && rule.peakUtcMinutes.some(([a, b]) => m >= a && m < b);
console.log(peak ? 'peak' : 'half price');`,
    gapsH: 'Three things this page does not decide',
    gaps: [
      'Make-up workdays. The official page says weekdays are peak and weekends are off-peak; it does not say what a make-up Saturday counts as. This page lists those dates in the JSON but does not apply them.',
      'Holidays after the calendar covers. Only years checked against the official notice are included. Past that, the answer still shows but says so.',
      'Which route your request takes. Half price is DeepSeek list pricing. A third-party provider decides its own prices.',
    ],
    srcH: 'Where the numbers come from',
    srcP: 'Prices and windows come from the official price page, checked on the date below. Product prices change; if this page and the official page disagree, the official page wins.',
    checked: 'Checked',
    official: 'Official price page',
    faqH: 'Questions people actually ask',
    faq: [
      ['Does my timezone change the answer?', 'No. The window is one moment in time for everyone. The page shows your local clock so you can see where you are, but two people in different countries get the same answer.'],
      ['Is it half price during Chinese holidays even if I am abroad?', 'Yes. The rule is about the Chinese calendar, not about where you are sitting.'],
      ['Do weekends have a peak at all?', 'Not any more. Weekends used to have peak hours; since 23 August 2026 both weekend days are off-peak in full.'],
      ['Are cached tokens half price too?', 'Yes, the cache hits drop by half as well. Only the speech discounts and the per-call search price are outside this rule.'],
    ],
  },

  zh: {
    title: 'DeepSeek 现在是五折时段吗',
    desc: '此刻是高峰还是空闲，直接给答案。空闲时段价格是高峰的一半：北京时间周一至周五 09:00–12:00、14:00–18:00 为高峰，其余时段包括周末与中国法定节假日全天为空闲。',
    h1: 'DeepSeek 现在是五折时段吗',
    status: '实时 · 与官方价格页核对过',
    lede: '空闲时段的 token 价格是高峰的一半。高峰为北京时间周一至周五 09:00–12:00、14:00–18:00，不含中国法定节假日；其余时段，以及周末和法定节假日的全天，都算空闲。',
    answerYes: '是 —— 五折',
    answerNo: '不是 —— 全价',
    subPeak: '工作日，正处在高峰窗口内。',
    subWeekend: '周末，全天空闲。',
    subHoliday: '中国法定节假日，全天空闲。',
    subOutside: '工作日，但不在高峰窗口内。',
    subUnknown: '这一天超出了本页收录的节假日日历，结论仍会给出，但请对着官方页面再核一次。',
    nowLabel: '你的时间',
    utcLabel: 'UTC',
    refresh: '页面上的时钟自己走，不请求任何接口——规则编译在页面里。',
    ruleH: '规则原文',
    ruleP: '工作日两个窗口，其余全部空闲。官方中英两个页面说的是同一件事，一个用北京时间，一个用 UTC。',
    tableHead: ['什么时候', '北京时间（UTC+8）', 'UTC', '价格'],
    rows: [
      ['周一至周五', '09:00–12:00', '01:00–04:00', '高峰'],
      ['周一至周五', '14:00–18:00', '06:00–10:00', '高峰'],
      ['周一至周五其余时段', '18:00–24:00、00:00–09:00', '10:00–24:00、00:00–01:00', '五折'],
      ['周六、周日', '全天', '全天', '五折'],
      ['中国法定节假日', '全天', '全天', '五折'],
    ],
    priceH: '五折指什么',
    priceP: '指模型 token：缓存命中输入、缓存未命中输入、输出都减半。语音接口另有一个限时折扣，跟时段无关；搜索与抓取按次计费，也不受时段影响。2026-12-30 核对：deepseek-flash 当前的模型版本仍是 DeepSeek-V4.1-Flash-1214，调用名与价格都没变。',
    priceTable: [
      ['deepseek-flash 缓存命中输入', '0.02', '0.04'],
      ['deepseek-flash 未命中输入', '1', '2'],
      ['deepseek-flash 输出', '4', '8'],
      ['deepseek-v4-pro 缓存命中输入', '0.15', '0.30'],
      ['deepseek-v4-pro 未命中输入', '4.5', '9.0'],
      ['deepseek-v4-pro 输出', '13.5', '27.0'],
    ],
    priceUnit: '元 / 百万 tokens',
    scriptH: '给脚本和其它工具用',
    scriptP: '规则以 JSON 发布，别的程序不必抓这个页面。里面带时段、节假日表和核对日期——请自己算答案，不要缓存「答案」。',
    scriptCode: `const rule = await (await fetch('https://www.dshtoolbox.com/tools/offpeak/rule.json')).json();
const at = new Date();
const m = at.getUTCHours() * 60 + at.getUTCMinutes();
const day = at.getUTCDay();
const md = at.toISOString().slice(5, 10);
const holiday = (rule.holidays[at.getUTCFullYear()] || []).includes(md);
const peak = !holiday && day !== 0 && day !== 6
  && rule.peakUtcMinutes.some(([a, b]) => m >= a && m < b);
console.log(peak ? '高峰' : '五折');`,
    gapsH: '本页不替你判断的三件事',
    gaps: [
      '调休补班。官方只写「周一至周五为高峰、周末全空闲」，没说补班的周六怎么算。本页把那些日期列在 JSON 里，但不套用。',
      '日历覆盖不到的年份。只收录经过官方通知核对的年份，超出的日期仍给结论，但会标出来。',
      '你的请求走哪条路由。五折是 DeepSeek 官方定价；第三方服务商自己定价。',
    ],
    srcH: '数字从哪里来',
    srcP: '价格与时段取自官方价格页，核对日期见下。产品价格会调整；本页与官方不一致时，以官方为准。',
    checked: '核对日期',
    official: '官方价格页',
    faqH: '实际会被问到的几个问题',
    faq: [
      ['我的时区会改变结论吗', '不会。窗口对所有人是同一个时刻。页面显示你的本地时间，只是为了让你看清自己在哪儿，但不同国家的人得到的答案是同一个。'],
      ['我在国外，中国节假日还算五折吗', '算。规则看的是中国日历，不是你人在哪里。'],
      ['周末有高峰吗', '现在没有了。以前周末也有高峰时段；2026 年 8 月 23 日起，周六周日全天都按空闲算。'],
      ['缓存命中的 token 也五折吗', '是，缓存命中同样减半。不受这条规则影响的只有语音的限时折扣和搜索抓取的按次计费。'],
    ],
  },
};
