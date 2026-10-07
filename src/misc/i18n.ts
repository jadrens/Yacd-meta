import { data as en } from '~/i18n/en';

const dict: Record<string, string> = en;

/**
 * 只有英文：查表 + 替换 {{name}} 占位符。原先的 i18next 每个组件都要 useTranslation()，
 * 代理页上千张节点卡片各建一次包装，这里是普通函数，组件直接 import 用。
 * 词条缺失时原样返回 key，和 i18next 的行为一致。
 */
export function t(key: string, vars?: Record<string, unknown>): string {
  const text = dict[key] ?? key;
  if (!vars) return text;
  return text.replace(/{{\s*(\w+)\s*}}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}
