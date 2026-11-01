import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import * as React from 'react';

import * as connAPI from '~/api/connections';
import * as proxiesAPI from '~/api/proxies';
import { t } from '~/misc/i18n';
import { readErrorMessage } from '~/misc/request-helper';
import { delayPatchesAtom, proxyFilterText, setDelayPatch } from '~/store/proxies';
import { useStoreActions } from '~/store/StateProvider';
import { toast } from '~/store/toast';
import { DelayMapping, FormattedProxyProvider, ProxiesMapping, ProxyItem } from '~/store/types';
import { ClashAPIConfig } from '~/types';

import {
  findReselectedGroups,
  formatProxyProviders,
  groupIntoDrawers,
  GroupNows,
  matchesFilter,
  mergeDelayMapping,
  parseFilterSegments,
  ProxiesAppConfig,
  resolveChain,
  retrieveGroupNamesFrom,
  snapshotGroupNows,
  splitItemsByLayout,
  withTimeout,
} from './utils';

const { useCallback, useEffect, useMemo, useRef, useState } = React;

export const PROXIES_QUERY_KEY = '/proxies';

type SwitchTo = { groupName: string; itemName: string };

export type ProxiesData = {
  proxies: ProxiesMapping;
  groupNames: string[];
  proxyProviders: FormattedProxyProvider[];
  /** 不属于任何提供商的节点，只有这批能单独调 /proxies/{name}/delay */
  dangleProxyNames: string[];
};

async function fetchProxiesData(apiConfig: ClashAPIConfig): Promise<ProxiesData> {
  const [proxiesData, providersData] = await Promise.all([
    proxiesAPI.fetchProxies(apiConfig),
    proxiesAPI.fetchProviderProxies(apiConfig),
  ]);

  const { providers: proxyProviders, proxies: providerProxies } = formatProxyProviders(
    providersData.providers,
  );
  const proxies = { ...providerProxies, ...proxiesData.proxies };
  // /proxies 的同名条目会盖掉 provider 那份，把 providerName 补回去
  for (const name of Object.keys(providerProxies)) {
    if (proxies[name]) {
      proxies[name] = { ...proxies[name], providerName: providerProxies[name].providerName };
    }
  }

  const [groupNames, proxyNames] = retrieveGroupNamesFrom(proxies);
  const dangleProxyNames = proxyNames.filter((name) => !providerProxies[name]);

  return { proxies, groupNames, proxyProviders, dangleProxyNames };
}

export function useProxiesQuery(apiConfig: ClashAPIConfig) {
  return useSuspenseQuery({
    queryKey: [PROXIES_QUERY_KEY, apiConfig],
    queryFn: () => fetchProxiesData(apiConfig),
    // 窗口重新聚焦时是否重拉由 staleTime 决定，30s 是旧实现手写的那个窗口
    staleTime: 30_000,
  });
}

/**
 * 缓存的读写入口。这里刻意不订阅查询——ProxyGroup / ProxyProvider 只在触发动作时
 * 需要读数据，订阅了会让它们跟着每次刷新重渲染，memo 就白做了。
 */
function useProxiesCache(apiConfig: ClashAPIConfig) {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => [PROXIES_QUERY_KEY, apiConfig], [apiConfig]);

  const getData = useCallback(
    () => queryClient.getQueryData<ProxiesData>(queryKey),
    [queryClient, queryKey],
  );
  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey }),
    [queryClient, queryKey],
  );

  return { queryClient, queryKey, getData, invalidate };
}

/**
 * 展示用的延迟表。合并规则见 utils 的 mergeDelayMapping；这里把上一轮结果留在 ref 里，
 * 逐项复用引用，否则批量测速时每次刷新都会让所有 Proxy 的 memo 失效。
 */
export function useDelayMapping(proxies: ProxiesMapping, dataUpdatedAt: number): DelayMapping {
  const patches = useAtomValue(delayPatchesAtom);
  const cache = useRef<{
    proxies: ProxiesMapping;
    patches: DelayMapping;
    dataUpdatedAt: number;
    result: DelayMapping;
  } | null>(null);

  const prev = cache.current;
  if (
    !prev ||
    prev.proxies !== proxies ||
    prev.patches !== patches ||
    prev.dataUpdatedAt !== dataUpdatedAt
  ) {
    const result = mergeDelayMapping(prev ? prev.result : {}, proxies, patches, dataUpdatedAt);
    const next = { proxies, patches, dataUpdatedAt, result };
    cache.current = next;
    return next.result;
  }
  return prev.result;
}

const noop = (): null => null;

// mihomo 的 URLTest 组把选中结果缓存 10s（adapter/outboundgroup/urltest.go 的 fastSingle），
// 测速刚结束时读到的 now 可能还是旧节点
const RECHECK_AFTER_TEST_MS = 11_000;

async function closeConnsOffLeaf(apiConfig: ClashAPIConfig, targets: [string, string][]) {
  if (targets.length === 0) return;
  const res = await connAPI.fetchConns(apiConfig);
  if (!res.ok) {
    console.log('unable to fetch all connections', res.statusText);
    return;
  }
  const { connections }: connAPI.ConnectionsData = await res.json();
  // 没有连接时 mihomo 返回 "connections": null
  const ids = (connections ?? [])
    // chains 逐层带上组名，嵌套了 group 的连接同样命中
    .filter(({ chains }) =>
      targets.some(([group, leaf]) => chains.includes(group) && !chains.includes(leaf)),
    )
    .map(({ id }) => id);
  await Promise.all(ids.map((id) => connAPI.closeConnById(apiConfig, id).catch(noop)));
}

function closePrevConns(apiConfig: ClashAPIConfig, proxies: ProxiesMapping, switchTo: SwitchTo) {
  const leaf = resolveChain(proxies, switchTo.groupName, switchTo.itemName)[0];
  closeConnsOffLeaf(apiConfig, [[switchTo.groupName, leaf]]).catch(noop);
}

function useRefreshAfterLatencyTest(apiConfig: ClashAPIConfig, autoCloseOldConns: boolean) {
  const { queryClient, queryKey, getData } = useProxiesCache(apiConfig);

  const snapshot = useCallback(() => snapshotGroupNows(getData()?.proxies ?? {}), [getData]);

  const refresh = useCallback(
    (before: GroupNows | undefined) => {
      const round = async () => {
        const data = await queryClient.fetchQuery({
          queryKey,
          queryFn: () => fetchProxiesData(apiConfig),
          staleTime: 0,
        });
        if (autoCloseOldConns && before) {
          await closeConnsOffLeaf(apiConfig, findReselectedGroups(before, data.proxies));
        }
      };
      // 不随组件卸载取消：测完立刻切走页面时，旧连接也要断
      setTimeout(() => round().catch(noop), RECHECK_AFTER_TEST_MS);
      return round().catch(noop);
    },
    [queryClient, queryKey, apiConfig, autoCloseOldConns],
  );

  return { snapshot, refresh };
}

/** 切换节点：先乐观改缓存，失败回滚并弹出后端给的原因 */
export function useSwitchProxy(apiConfig: ClashAPIConfig, autoCloseOldConns: boolean) {
  const { queryClient, queryKey, getData, invalidate } = useProxiesCache(apiConfig);

  const { mutate } = useMutation({
    mutationFn: async ({ groupName, itemName }: SwitchTo) => {
      const res = await proxiesAPI.requestToSwitchProxy(apiConfig, groupName, itemName);
      if (!res.ok) throw new Error(await readErrorMessage(res));
    },
    onMutate: async ({ groupName, itemName }: SwitchTo) => {
      await queryClient.cancelQueries({ queryKey });
      const snapshot = getData();
      queryClient.setQueryData<ProxiesData>(queryKey, (old) => {
        const group = old?.proxies[groupName];
        if (!old || !group?.now) return old;
        return {
          ...old,
          proxies: { ...old.proxies, [groupName]: { ...group, now: itemName } },
        };
      });
      return { snapshot };
    },
    onError: (err, { groupName }, ctx) => {
      if (ctx?.snapshot) queryClient.setQueryData(queryKey, ctx.snapshot);
      toast('error', t('switch_proxy_failed', { group: groupName, message: err.message }));
    },
    onSuccess: (_data, switchTo) => {
      if (!autoCloseOldConns) return;
      const data = getData();
      if (data) closePrevConns(apiConfig, data.proxies, switchTo);
    },
    onSettled: () => invalidate(),
  });

  return useCallback(
    (groupName: string, itemName: string) => mutate({ groupName, itemName }),
    [mutate],
  );
}

/**
 * 单个节点测速。结果只落在 delay patch 里，不动查询缓存——后端的 history 会在
 * 下一次刷新时带上同样的数字。失败原因走 toast，patch 里只留 failed 标志。
 * silent 供批量测速用：几百个节点各弹一条通知没法看。
 */
export function useTestProxyLatency(apiConfig: ClashAPIConfig, appConfig: ProxiesAppConfig) {
  const { latencyTestUrl, latencyTestTimeout, latencyTestExpectedStatus } = appConfig;

  return useCallback(
    async (name: string, providerName?: string, options?: { silent?: boolean }) => {
      setDelayPatch(name, { testing: true, failed: false });

      let delayNumber: number | undefined;
      let message = '';
      try {
        const res = providerName
          ? await proxiesAPI.healthcheckProviderProxy(
              apiConfig,
              providerName,
              name,
              latencyTestUrl,
              latencyTestTimeout,
              latencyTestExpectedStatus,
            )
          : await proxiesAPI.requestDelayForProxy(
              apiConfig,
              name,
              latencyTestUrl,
              latencyTestTimeout,
              latencyTestExpectedStatus,
            );
        if (res.ok) {
          const body = await res.json().catch((): undefined => undefined);
          delayNumber = body?.delay;
        } else {
          message = await readErrorMessage(res);
        }
      } catch (err) {
        message = (err as Error).message || 'Request failed';
      }

      const number = typeof delayNumber === 'number' && delayNumber > 0 ? delayNumber : undefined;
      const failed = Boolean(message) || number === undefined;
      setDelayPatch(name, { number, failed, testing: false });
      if (failed && !options?.silent) {
        toast('error', t('test_latency_failed', { name, message: message || 'Timeout' }));
      }
    },
    [apiConfig, latencyTestUrl, latencyTestTimeout, latencyTestExpectedStatus],
  );
}

async function healthcheckProvider(apiConfig: ClashAPIConfig, name: string, timeout: number) {
  await withTimeout(timeout, async (signal) => {
    try {
      await proxiesAPI.healthcheckProviderByName(apiConfig, name, signal);
    } catch (err) {
      // 客户端超时触发的 AbortError 也走这里，忽略即可
    }
  });
}

export function useHealthcheckProvider(
  apiConfig: ClashAPIConfig,
  appConfig: ProxiesAppConfig,
): [(name: string) => void, boolean] {
  const { snapshot, refresh } = useRefreshAfterLatencyTest(apiConfig, appConfig.autoCloseOldConns);
  const { mutate, isPending } = useMutation({
    mutationFn: (name: string) =>
      healthcheckProvider(apiConfig, name, appConfig.providerHealthcheckTimeout),
    onMutate: snapshot,
    onSettled: (_data, _err, _name, before) => refresh(before),
  });
  return [mutate, isPending];
}

export function useUpdateProviderItem(
  apiConfig: ClashAPIConfig,
): [(name: string) => void, boolean] {
  const { invalidate } = useProxiesCache(apiConfig);
  const { mutate, isPending } = useMutation({
    mutationFn: (name: string) => proxiesAPI.updateProviderByName(apiConfig, name),
    onSettled: () => invalidate(),
  });
  return [mutate, isPending];
}

export function useUpdateProviderItems(
  apiConfig: ClashAPIConfig,
  names: string[],
): [() => void, boolean] {
  const { invalidate } = useProxiesCache(apiConfig);
  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      for (const name of names) {
        await proxiesAPI.updateProviderByName(apiConfig, name).catch(noop);
      }
    },
    onSettled: () => invalidate(),
  });
  return [mutate, isPending];
}

function filterAvailableProxies(list: string[], delay: DelayMapping) {
  return list.filter((name) => {
    const d = delay[name];
    if (d === undefined) {
      return true;
    }
    if (d.number === 0) {
      return false;
    }
    return true;
  });
}

const ProxySortingFns = {
  Natural: (proxies: string[]) => proxies,
  NameAsc: (proxies: string[]) => {
    return proxies.sort();
  },
  NameDesc: (proxies: string[]) => {
    return proxies.sort((a, b) => {
      if (a > b) return -1;
      if (a < b) return 1;
      return 0;
    });
  },
};

type ProxySortBy = keyof typeof ProxySortingFns;

function filterAvailableProxiesAndSort(
  all: string[],
  delay: DelayMapping,
  hideUnavailableProxies: boolean,
  segments: string[],
  proxySortBy: string,
) {
  let filtered = [...all];
  if (hideUnavailableProxies) {
    filtered = filterAvailableProxies(all, delay);
  }

  if (segments.length > 0) {
    filtered = filtered.filter((name) => matchesFilter(name, segments));
  }
  // proxySortBy 来自 localStorage，可能是旧版本留下的、已经不存在的排序名
  const sortFn = ProxySortingFns[proxySortBy as ProxySortBy] ?? ProxySortingFns.Natural;
  return sortFn(filtered);
}

const EMPTY_SEGMENTS: string[] = [];

/** 搜索框当前的分词，空数组表示没有搜索 */
export function useFilterSegments(): string[] {
  const filterText = useAtomValue(proxyFilterText);
  return useMemo(() => parseFilterSegments(filterText), [filterText]);
}

export function useFilteredAndSorted(
  all: string[],
  delay: DelayMapping,
  hideUnavailableProxies: boolean,
  proxySortBy: string,
  /** 组名本身命中搜索时，组内节点就不再过滤，整组原样展示 */
  skipTextFilter = false,
) {
  const segments = useFilterSegments();
  const effectiveSegments = skipTextFilter ? EMPTY_SEGMENTS : segments;
  // 只有隐藏不可用才看延迟表，其余情况不让测速刷新带着整组重算
  const delayDep = hideUnavailableProxies ? delay : null;
  const prev = useRef<string[]>(all);
  return useMemo(() => {
    const next = filterAvailableProxiesAndSort(
      all,
      delay,
      hideUnavailableProxies,
      effectiveSegments,
      proxySortBy,
    );
    // 内容没变就沿用上一份数组：下游 groupDialerVariants 和几百个节点卡片的 memo 都认引用
    if (sameNames(prev.current, next)) return prev.current;
    prev.current = next;
    return next;
    // delay 经 delayDep 有条件地参与依赖
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [all, delayDep, hideUnavailableProxies, effectiveSegments, proxySortBy]);
}

function sameNames(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** 单个组里的搜索：和顶栏的全局搜索叠加，只在这个组的节点里再筛一遍 */
export function useGroupSearch(names: string[]) {
  const [query, setQuery] = useState('');
  const segments = useMemo(() => parseFilterSegments(query), [query]);
  const shown = useMemo(
    () => (segments.length > 0 ? names.filter((n) => matchesFilter(n, segments)) : names),
    [names, segments],
  );
  return { query, setQuery, shown };
}

/**
 * 元素是否已经滚到页面顶栏上方看不见了（被 sticky 顶栏盖住也算）。
 * 只看「往上滚出去」，在视口下方还没滚到的不算，否则长列表里每个没看到的组都会报「看不见」。
 */
export function useScrolledPast(ref: React.RefObject<HTMLElement | null>, enabled: boolean) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) {
      setPast(false);
      return;
    }
    let io: IntersectionObserver | undefined;
    // 顶栏高度随断点变（窄屏两行），建观察器时量一次。但不能在挂载的 effect 里当场量：
    // 页面刚挂上上万个节点，读位置会逼浏览器提前同步排一遍版。rAF 回调在这一帧排版前执行，
    // 从里面挂的定时器一定落在排版之后，那时布局是干净的，读取几乎不花时间
    let timer: ReturnType<typeof setTimeout> | undefined;
    const setup = () => {
      const pageHeader = document.querySelector('header');
      const top = pageHeader
        ? Math.max(0, Math.round(pageHeader.getBoundingClientRect().bottom))
        : 0;
      io = new IntersectionObserver(
        ([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.top < top),
        { rootMargin: `-${top}px 0px 0px 0px` },
      );
      io.observe(el);
    };
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(setup, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      io?.disconnect();
    };
  }, [ref, enabled]);
  return past;
}

/** 代理组：组名命中，或组内有节点命中，才留在列表里 */
export function useVisibleGroupNames(groupNames: string[], proxies: ProxiesMapping): string[] {
  const segments = useFilterSegments();
  return useMemo(() => {
    if (segments.length === 0) return groupNames;
    return groupNames.filter((name) => {
      if (matchesFilter(name, segments)) return true;
      const group = proxies[name] as (ProxyItem & { all?: string[] }) | undefined;
      return (group?.all ?? []).some((n) => matchesFilter(n, segments));
    });
  }, [groupNames, proxies, segments]);
}

/** 提供商：同上，名称命中或旗下有节点命中 */
export function useVisibleProviders(providers: FormattedProxyProvider[]): FormattedProxyProvider[] {
  const segments = useFilterSegments();
  return useMemo(() => {
    if (segments.length === 0) return providers;
    return providers.filter(
      (p) => matchesFilter(p.name, segments) || p.proxies.some((n) => matchesFilter(n, segments)),
    );
  }, [providers, segments]);
}

/**
 * 搜索时，仅因为「组内节点命中」才留下来的卡片会自动展开——否则只能看到一排
 * 圆点，还得手动点开才能看见搜到的节点。用户手动收起时用本地 override 记下来，
 * 不写进持久化的折叠状态；搜索词一变就重置。
 */
export function useFilterAwareCollapse({
  isOpen,
  nameMatched,
  onToggle,
}: {
  isOpen: boolean;
  nameMatched: boolean;
  onToggle: (next: boolean) => void;
}): [boolean, () => void] {
  const segments = useFilterSegments();
  const [collapseOverride, setCollapseOverride] = useState(false);

  useEffect(() => {
    setCollapseOverride(false);
  }, [segments]);

  const forceOpen = segments.length > 0 && !nameMatched && !collapseOverride;
  const effectiveIsOpen = isOpen || forceOpen;

  const toggle = useCallback(() => {
    if (forceOpen) {
      setCollapseOverride(true);
      return;
    }
    onToggle(!effectiveIsOpen);
  }, [forceOpen, effectiveIsOpen, onToggle]);

  return [effectiveIsOpen, toggle];
}

export function useProxiesPage({
  groupNames,
  proxyProviders,
  proxiesLayout,
}: {
  groupNames: string[];
  proxyProviders: FormattedProxyProvider[];
  proxiesLayout: string;
}) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const closeSettings = useCallback(() => {
    setIsSettingsOpen(false);
  }, []);
  const toggleSettings = useCallback(() => {
    setIsSettingsOpen((v) => !v);
  }, []);

  const [activeTab, setActiveTab] = useState<'proxies' | 'providers'>('proxies');

  const groupEntries = useMemo(() => groupIntoDrawers(groupNames), [groupNames]);
  const drawerNames = useMemo(
    () => groupEntries.filter((entry) => entry.kind === 'drawer').map((entry) => entry.name),
    [groupEntries],
  );
  const proxyGroups = useMemo(() => {
    const formatted = groupEntries.map((entry, i) => ({ entry, i }));
    return splitItemsByLayout(formatted, proxiesLayout);
  }, [groupEntries, proxiesLayout]);

  const providers = useMemo(() => {
    const formatted = proxyProviders.map((item, i) => ({ item, i }));
    return splitItemsByLayout(formatted, proxiesLayout);
  }, [proxyProviders, proxiesLayout]);

  return {
    isSettingsOpen,
    toggleSettings,
    closeSettings,
    activeTab,
    setActiveTab,
    proxyGroups,
    drawerNames,
    providers,
  };
}

/**
 * 「全部收起 / 全部展开」：只要当前标签页下还有展开的分组就收起全部，
 * 全部已收起时再点则展开全部。按 C 键收起全部。
 */
export function useCollapseAll({
  keys,
  collapsibleIsOpen,
}: {
  /** 折叠状态的完整键，形如 `proxyGroup:名称` */
  keys: string[];
  collapsibleIsOpen: Record<string, boolean>;
}): [() => void, boolean] {
  const {
    app: { updateCollapsibleIsOpenBulk },
  } = useStoreActions();

  const allCollapsed = useMemo(
    () => !keys.some((key) => collapsibleIsOpen[key]),
    [keys, collapsibleIsOpen],
  );

  const toggleAll = useCallback(() => {
    updateCollapsibleIsOpenBulk(keys, allCollapsed);
  }, [updateCollapsibleIsOpenBulk, keys, allCollapsed]);

  // 全局快捷键 C：只收起不展开，连按也不会来回切换
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'c' && e.key !== 'C') return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.defaultPrevented) return;
      if (isEditableTarget(e.target)) return;
      updateCollapsibleIsOpenBulk(keys, false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [updateCollapsibleIsOpenBulk, keys]);

  return [toggleAll, allCollapsed];
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}
