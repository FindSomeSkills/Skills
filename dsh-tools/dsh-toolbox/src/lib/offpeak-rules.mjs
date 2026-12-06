// DeepSeek 峰谷计价的规则，唯一一份来源。
// 页面、rule.json、判断函数都从这里取，改规则只改这个文件。
//
// 依据：https://api-docs.deepseek.com/zh-cn/quick_start/pricing/
//   北京时间周一至周五（不含中国法定节假日）9:00–12:00、14:00–18:00 为高峰，
//   其余时段（含周末与中国法定节假日全天）为空闲时段，价格是高峰的一半。
// 同一页英文版用 UTC 表述：01:00–04:00、06:00–10:00。

export const VERIFIED_ON = '2026-12-06';
export const SOURCE = 'https://api-docs.deepseek.com/zh-cn/quick_start/pricing/';
export const SOURCE_EN = 'https://api-docs.deepseek.com/quick_start/pricing/';

// 高峰窗口，UTC 分钟数，左闭右开
export const PEAK_UTC_MINUTES = [
  [1 * 60, 4 * 60],
  [6 * 60, 10 * 60],
];

// 高峰只落在周一到周五（UTC 口径与北京口径的星期是同一天，因为窗口都在 UTC 凌晨到上午）
export const PEAK_WEEKDAYS = [1, 2, 3, 4, 5];

// 中国法定节假日：整天算空闲。只收经过官方通知核对的年份。
// 覆盖不到的日期由页面显式标「未覆盖」，不猜。
export const HOLIDAYS = {
  '2026': [
    '01-01', '01-02', '01-03', // 元旦
    '02-15', '02-16', '02-17', '02-18', '02-19', '02-20', '02-21', '02-22', '02-23', // 春节
    '04-04', '04-05', '04-06', // 清明
    '05-01', '05-02', '05-03', '05-04', '05-05', // 劳动节
    '06-19', '06-20', '06-21', // 端午
    '09-25', '09-26', '09-27', // 中秋
    '10-01', '10-02', '10-03', '10-04', '10-05', '10-06', '10-07', // 国庆
  ],
  '2027': [
    '01-01', '01-02', '01-03', // 元旦（国务院 2026-11-05 通知）
    '02-05', '02-06', '02-07', '02-08', '02-09', '02-10', '02-11', '02-12', '02-13', // 春节
    '05-01', '05-02', '05-03', '05-04', '05-05', // 劳动节
    '06-09', // 端午
    '10-01', '10-02', '10-03', '10-04', '10-05', '10-06', '10-07', // 国庆
  ],
};

export const COVERED_YEARS = Object.keys(HOLIDAYS);

// 调休补班的周六/周日：官方通知里是工作日，但文档只说「周一至周五」与「周末全天空闲」，
// 没说补班日怎么算。按用户要求不猜，如实标成「需要按官方核对」。
export const MAKEUP_WORKDAYS = {
  '2026': ['02-14', '02-28'],
  '2027': ['01-31', '02-14', '05-08'],
};

const pad = (n) => String(n).padStart(2, '0');

/** 判断某一时刻的状态。全部按 UTC 算，显示才换成本地时间。 */
export function judge(at = new Date()) {
  const year = String(at.getUTCFullYear());
  const monthDay = `${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`;
  const utcMinutes = at.getUTCHours() * 60 + at.getUTCMinutes();
  const weekday = at.getUTCDay(); // 0 = 周日
  const weekend = weekday === 0 || weekday === 6;

  const covered = Boolean(HOLIDAYS[year]);
  const holiday = covered ? HOLIDAYS[year].includes(monthDay) : null;
  const makeup = Boolean(MAKEUP_WORKDAYS[year]?.includes(monthDay));
  const inWindow = PEAK_UTC_MINUTES.some(([a, b]) => utcMinutes >= a && utcMinutes < b);

  // 优先级：节假日整天空闲 > 周末整天空闲 > 工作日窗口内高峰
  let peak = false;
  let reason = 'peak-window';
  if (holiday === true) {
    peak = false;
    reason = 'holiday';
  } else if (weekend) {
    peak = false;
    reason = 'weekend';
  } else if (inWindow) {
    peak = true;
    reason = 'peak-window';
  } else {
    peak = false;
    reason = 'outside-window';
  }

  return {
    at: at.toISOString(),
    peak,
    halfPrice: !peak,
    reason,
    weekend,
    holiday,
    makeup,
    coveredYear: covered,
    utcMinutes,
    weekday,
  };
}

/** 给脚本用的快照：规则本身，不含「现在」。 */
export function ruleSnapshot(now = new Date()) {
  return {
    verifiedOn: VERIFIED_ON,
    source: SOURCE,
    peakUtcMinutes: PEAK_UTC_MINUTES,
    peakWeekdays: PEAK_WEEKDAYS,
    holidays: HOLIDAYS,
    coveredYears: COVERED_YEARS,
    makeupWorkdays: MAKEUP_WORKDAYS,
    makeupNote: 'makeup workdays are listed but not applied: the official page does not state whether they are peak',
    generatedAt: now.toISOString(),
  };
}
