import AR from 'flag-svg/AR.svg?no-inline';
import AU from 'flag-svg/AU.svg?no-inline';
import BR from 'flag-svg/BR.svg?no-inline';
import CA from 'flag-svg/CA.svg?no-inline';
import CN from 'flag-svg/CN.svg?no-inline';
import DE from 'flag-svg/DE.svg?no-inline';
import EU from 'flag-svg/EU.svg?no-inline';
import FR from 'flag-svg/FR.svg?no-inline';
import GB from 'flag-svg/GB.svg?no-inline';
import HK from 'flag-svg/HK.svg?no-inline';
import ID from 'flag-svg/ID.svg?no-inline';
import IN from 'flag-svg/IN.svg?no-inline';
import JP from 'flag-svg/JP.svg?no-inline';
import KR from 'flag-svg/KR.svg?no-inline';
import MO from 'flag-svg/MO.svg?no-inline';
import MY from 'flag-svg/MY.svg?no-inline';
import NL from 'flag-svg/NL.svg?no-inline';
import PH from 'flag-svg/PH.svg?no-inline';
import RU from 'flag-svg/RU.svg?no-inline';
import SG from 'flag-svg/SG.svg?no-inline';
import TH from 'flag-svg/TH.svg?no-inline';
import TR from 'flag-svg/TR.svg?no-inline';
import TW from 'flag-svg/TW.svg?no-inline';
import US from 'flag-svg/US.svg?no-inline';
import VN from 'flag-svg/VN.svg?no-inline';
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
  LuWaypoints,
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

// country-flag-icons 的 3:2 国旗以独立 SVG 文件引用（?no-inline），不进 JS 包，用到哪面才下载哪面；
// 宽占满图标位，高按比例缩
function flag(src: string): GroupIconComponent {
  return function FlagIcon({ size }) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={(size * 2) / 3}
        decoding="async"
        style={{ borderRadius: 2, display: 'block' }}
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

// 按地区命名的组：ISO 代码、三字母代码、英文名、中文名。容易和普通单词撞的代码（in、id、my、th…）只认全名
const REGIONS: [string, string][] = [
  ['cn|chn|china|中国|大陆|回国', CN],
  ['hk|hkg|hong ?kong|香港', HK],
  ['tw|twn|taiwan|台湾|臺灣', TW],
  ['mo|macau|macao|澳门|澳門', MO],
  ['jp|jpn|japan|日本', JP],
  ['kr|kor|korea|south korea|韩国|韓國', KR],
  ['sg|sgp|singapore|新加坡|狮城|獅城', SG],
  ['us|usa|united states|america|美国|美國', US],
  ['ca|can|canada|加拿大', CA],
  ['uk|gb|gbr|united kingdom|britain|英国|英國', GB],
  ['eu|europe|欧洲|歐洲|欧盟', EU],
  ['de|deu|germany|德国|德國', DE],
  ['fr|fra|france|法国|法國', FR],
  ['nl|nld|netherlands|荷兰|荷蘭', NL],
  ['ru|rus|russia|俄罗斯|俄羅斯', RU],
  ['tr|tur|turkey|türkiye|土耳其', TR],
  ['au|aus|australia|澳大利亚|澳洲', AU],
  ['india|印度', IN],
  ['indonesia|印尼|印度尼西亚', ID],
  ['malaysia|马来西亚|馬來西亞', MY],
  ['thailand|泰国|泰國', TH],
  ['vn|vnm|vietnam|越南', VN],
  ['philippines|菲律宾|菲律賓', PH],
  ['br|bra|brazil|巴西', BR],
  ['argentina|阿根廷', AR],
];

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
  [/^proxy-china\b/i, flag(CN)],
  ...REGIONS.map(([names, Flag]): [RegExp, GroupIconComponent] => [
    // 后面不能再跟字母：us 不会命中 user，de 不会命中 default；SG01、jp-01、香港 IPLC 都算
    new RegExp(`^(?:${names})(?![a-z])`, 'i'),
    flag(Flag),
  ]),
];

export function getGroupIcon(name: string): GroupIconComponent | undefined {
  return GROUP_ICONS.find(([re]) => re.test(name))?.[1];
}

// 组名自己以 emoji / 国旗开头时已经有“图标”了，不再补
export function hasLeadingEmoji(name: string): boolean {
  return /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator})/u.test(name);
}

const DefaultGroupIcon = tint(LuWaypoints, 'var(--color-text-secondary)');

/**
 * 代理组标题前的图标：配置里 proxy-groups[].icon 给的图片优先（加载失败回退），
 * 其次按组名匹配，都没有就用通用图标
 */
export function GroupIcon({ name, src, size }: { name: string; src?: string; size: number }) {
  const [broken, setBroken] = React.useState(false);
  if (src && !broken) {
    return (
      <img
        src={src}
        width={size}
        height={size}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        style={{ display: 'block', objectFit: 'contain' }}
      />
    );
  }
  const Icon = getGroupIcon(name) ?? DefaultGroupIcon;
  return <Icon size={size} />;
}

/**
 * GeoSite 规则命中的站点集合，比如 google、category-ads-all、openai@cn，
 * 去掉 category- 前缀和 @属性后套用组图标的同一张表。
 */
export function getGeositeIcon(payload: string): GroupIconComponent | undefined {
  if (!payload) return undefined;
  return getGroupIcon(payload.replace(/^category-/i, '').replace(/@.*$/, ''));
}
