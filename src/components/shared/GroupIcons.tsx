import CN from 'country-flag-icons/react/3x2/CN';
import JP from 'country-flag-icons/react/3x2/JP';
import TW from 'country-flag-icons/react/3x2/TW';
import US from 'country-flag-icons/react/3x2/US';
import * as React from 'react';
import type { IconType } from 'react-icons';
import { FcGoogle } from 'react-icons/fc';
import {
  LuBan,
  LuDownload,
  LuGamepad2,
  LuGlobe,
  LuLifeBuoy,
  LuMessageCircle,
  LuScale,
  LuShieldAlert,
  LuSparkles,
  LuTv,
} from 'react-icons/lu';
import {
  SiAnthropic,
  SiApple,
  SiBitcoin,
  SiClaude,
  SiDiscord,
  SiGithub,
  SiMeta,
  SiNetflix,
  SiOpenai,
  SiPixiv,
  SiReddit,
  SiTelegram,
  SiTiktok,
  SiTwitch,
  SiWhatsapp,
  SiX,
  SiYoutube,
} from 'react-icons/si';

type GroupIconComponent = (props: { size: number }) => React.ReactElement;

// 本身就是黑白配色的品牌（Anthropic、OpenAI、Apple、GitHub）跟随主题：浅色下黑、深色下白
const MONO = 'var(--color-text-highlight)';

function tint(Icon: IconType, color: string): GroupIconComponent {
  return function TintedIcon({ size }) {
    return <Icon size={size} color={color} />;
  };
}

type FlagComponent = typeof CN;

// country-flag-icons 的 3:2 国旗，宽占满图标位，高按比例缩
function flag(Flag: FlagComponent): GroupIconComponent {
  return function FlagIcon({ size }) {
    return (
      <Flag
        aria-hidden
        style={{ width: size, height: (size * 2) / 3, borderRadius: 2, display: 'block' }}
      />
    );
  };
}

function MicrosoftIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path fill="#F25022" d="M1 1h10.5v10.5H1z" />
      <path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z" />
      <path fill="#00A4EF" d="M1 12.5h10.5V23H1z" />
      <path fill="#FFB900" d="M12.5 12.5H23V23H12.5z" />
    </svg>
  );
}

// Simple Icons 的 Gemini 星形，原版只有单色，这里补上渐变
const GEMINI_PATH =
  'M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81';

function GeminiIcon({ size }: { size: number }) {
  // 页面上可能同时有好几个，渐变 id 不能撞
  const id = `gemini${React.useId().replace(/[^\w-]/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="24" x2="24" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4796E3" />
          <stop offset="0.5" stopColor="#9177C7" />
          <stop offset="1" stopColor="#CA6673" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d={GEMINI_PATH} />
    </svg>
  );
}

function GoogleIcon({ size }: { size: number }) {
  return <FcGoogle size={size} />;
}

// 组名开头命中就在名称前加图标，不分大小写；按顺序取第一个命中的。
// 品牌图标来自 Simple Icons，通用图标来自 Lucide（都经 react-icons），国旗来自 country-flag-icons
const GROUP_ICONS: [RegExp, GroupIconComponent][] = [
  [/^anthropic/i, tint(SiAnthropic, MONO)],
  [/^claude/i, tint(SiClaude, '#D97757')],
  [/^(openai|chatgpt)/i, tint(SiOpenai, MONO)],
  [/^gemini/i, GeminiIcon],
  [/^google/i, GoogleIcon],
  [/^apple/i, tint(SiApple, MONO)],
  [/^microsoft/i, MicrosoftIcon],
  [/^meta\b/i, tint(SiMeta, '#0082FB')],
  [/^github/i, tint(SiGithub, MONO)],
  [/^telegram/i, tint(SiTelegram, '#26A5E4')],
  [/^whatsapp/i, tint(SiWhatsapp, '#25D366')],
  [/^(x|twitter)\b/i, tint(SiX, MONO)],
  [/^reddit/i, tint(SiReddit, '#FF4500')],
  [/^discord/i, tint(SiDiscord, '#5865F2')],
  [/^tiktok/i, tint(SiTiktok, MONO)],
  [/^pixiv/i, tint(SiPixiv, '#0096FA')],
  [/^youtube/i, tint(SiYoutube, '#FF0000')],
  [/^netflix/i, tint(SiNetflix, '#E50914')],
  [/^twitch/i, tint(SiTwitch, '#9146FF')],
  // 巴哈姆特（动画疯）在 Simple Icons 里没有
  [/^bahamut/i, tint(LuGamepad2, '#00B0B6')],
  // ai-select、otherai 这类泛指 AI 的组；\b 防止 aircraft 之类误中
  [/^(ai\b|otherai)/i, tint(LuSparkles, '#8B5CF6')],
  [/^stream/i, tint(LuTv, '#EC4899')],
  [/^social/i, tint(LuMessageCircle, '#3B82F6')],
  [/^crypto/i, tint(SiBitcoin, '#F7931A')],
  [/^ads/i, tint(LuBan, '#EF4444')],
  [/^(censer|gfw)/i, tint(LuShieldAlert, '#F59E0B')],
  [/^(download|cdn-gb-down)/i, tint(LuDownload, '#10B981')],
  [/^fallback/i, tint(LuLifeBuoy, '#F97316')],
  [/^load\b/i, tint(LuScale, '#14B8A6')],
  [/^global$/i, tint(LuGlobe, '#0EA5E9')],
  [/^(proxy-china|cn)\b/i, flag(CN)],
  [/^tw\b/i, flag(TW)],
  [/^jp\b/i, flag(JP)],
  [/^us\b/i, flag(US)],
];

export function getGroupIcon(name: string): GroupIconComponent | undefined {
  return GROUP_ICONS.find(([re]) => re.test(name))?.[1];
}

/**
 * GeoSite 规则命中的站点集合，比如 google、category-ads-all、openai@cn，
 * 去掉 category- 前缀和 @属性后套用组图标的同一张表。
 */
export function getGeositeIcon(payload: string): GroupIconComponent | undefined {
  if (!payload) return undefined;
  return getGroupIcon(payload.replace(/^category-/i, '').replace(/@.*$/, ''));
}
