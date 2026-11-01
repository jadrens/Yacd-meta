import cx from 'clsx';
import * as React from 'react';

import { ProxiesHeader } from '~/components/proxies/ProxiesHeader';
import { ProxyGroup } from '~/components/proxies/ProxyGroup';
import { ProxyGroupDrawer } from '~/components/proxies/ProxyGroupDrawer';
import { ProxyProvider } from '~/components/proxies/ProxyProvider';
import {
  useCollapseAll,
  useDelayMapping,
  useProxiesPage,
  useProxiesQuery,
  useUpdateProviderItems,
  useVisibleGroupNames,
  useVisibleProviders,
} from '~/modules/proxies/hooks';
import { ProxiesAppConfig } from '~/modules/proxies/utils';
import { ClashAPIConfig } from '~/types';

import s0 from './Proxies.module.scss';

type Props = {
  collapsibleIsOpen: Record<string, boolean>;
  apiConfig: ClashAPIConfig;
  appConfig: ProxiesAppConfig;
};

export default function Proxies({ collapsibleIsOpen, apiConfig, appConfig }: Props) {
  // the panel's configured test URL only feeds the latency-color threshold here;
  // the actual URL used per request is resolved in the mutation hooks
  const httpsLatencyTest = appConfig.latencyTestUrl.startsWith('https://');

  const { data, dataUpdatedAt } = useProxiesQuery(apiConfig);
  const { proxies, groupNames, proxyProviders } = data;
  const delay = useDelayMapping(proxies, dataUpdatedAt);

  // 搜索同时作用于代理组/提供商本身和它们旗下的节点
  const visibleGroupNames = useVisibleGroupNames(groupNames, proxies);
  const visibleProviders = useVisibleProviders(proxyProviders);

  const {
    isSettingsOpen,
    toggleSettings,
    closeSettings,
    activeTab,
    setActiveTab,
    proxyGroups,
    drawerNames,
    providers,
  } = useProxiesPage({
    groupNames: visibleGroupNames,
    proxyProviders: visibleProviders,
    proxiesLayout: appConfig.proxiesLayout,
  });

  const providerNames = React.useMemo(
    () => proxyProviders.map((item) => item.name),
    [proxyProviders],
  );
  const visibleProviderNames = React.useMemo(
    () => visibleProviders.map((item) => item.name),
    [visibleProviders],
  );

  // 折叠是视图操作，只作用于搜索后可见的卡片；代理组页连同组抽屉一起收放
  const collapseKeys = React.useMemo(
    () =>
      activeTab === 'proxies'
        ? [
            ...visibleGroupNames.map((name) => `proxyGroup:${name}`),
            ...drawerNames.map((name) => `proxyGroupDrawer:${name}`),
          ]
        : visibleProviderNames.map((name) => `proxyProvider:${name}`),
    [activeTab, visibleGroupNames, drawerNames, visibleProviderNames],
  );
  const [toggleCollapseAll, allCollapsed] = useCollapseAll({
    keys: collapseKeys,
    collapsibleIsOpen,
  });

  const [updateAllProviders, isUpdatingProviders] = useUpdateProviderItems(
    apiConfig,
    providerNames,
  );

  // 名称行数和卡片最小宽度写成根节点上的 CSS 变量：节点卡片也会出现在
  // 走 portal 的 Popover 里（dialer-proxy 变体），挂在 .page 上够不着。
  // 用 layout effect：在浏览器第一次排版前写好，否则写入会让刚排完的上万个节点整页重排
  const { proxyNameLines, proxyCardMinWidth } = appConfig;
  React.useLayoutEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--proxy-name-lines', String(proxyNameLines));
    if (proxyCardMinWidth > 0) root.setProperty('--proxy-card-min-w', `${proxyCardMinWidth}px`);
    else root.removeProperty('--proxy-card-min-w');
    return () => {
      root.removeProperty('--proxy-name-lines');
      root.removeProperty('--proxy-card-min-w');
    };
  }, [proxyNameLines, proxyCardMinWidth]);

  const containerClassName = cx(s0.groupsContainer, {
    [s0.doubleColumn]: appConfig.proxiesLayout === 'double',
  });

  const content =
    activeTab === 'proxies' ? (
      <div className={containerClassName}>
        {proxyGroups.map((column, i) => (
          <div key={i} className={s0.column}>
            {column.map(({ entry, i: originalIndex }) => (
              <div
                className={s0.group}
                key={`${entry.kind}:${entry.name}`}
                style={{ order: originalIndex }}
              >
                {entry.kind === 'drawer' ? (
                  <ProxyGroupDrawer
                    name={entry.name}
                    members={entry.members}
                    delay={delay}
                    apiConfig={apiConfig}
                    appConfig={appConfig}
                    proxies={proxies}
                    collapsibleIsOpen={collapsibleIsOpen}
                    httpsLatencyTest={httpsLatencyTest}
                  />
                ) : (
                  <ProxyGroup
                    name={entry.name}
                    delay={delay}
                    apiConfig={apiConfig}
                    appConfig={appConfig}
                    proxies={proxies}
                    isOpen={Boolean(collapsibleIsOpen[`proxyGroup:${entry.name}`])}
                    httpsLatencyTest={httpsLatencyTest}
                  />
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    ) : (
      <div className={containerClassName}>
        {providers.map((column, i) => (
          <div key={i} className={s0.column}>
            {column.map(({ item, i: originalIndex }) => (
              <div className={s0.group} key={item.name} style={{ order: originalIndex }}>
                <ProxyProvider
                  name={item.name}
                  proxies={item.proxies}
                  type={item.type}
                  vehicleType={item.vehicleType}
                  updatedAt={item.updatedAt}
                  subscriptionInfo={item.subscriptionInfo}
                  proxyMapping={proxies}
                  httpsLatencyTest={httpsLatencyTest}
                  delay={delay}
                  isOpen={Boolean(collapsibleIsOpen[`proxyProvider:${item.name}`])}
                  apiConfig={apiConfig}
                  appConfig={appConfig}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    );

  return (
    <div className={s0.page}>
      <ProxiesHeader
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        groupCount={visibleGroupNames.length}
        providerCount={proxyProviders.length}
        visibleProviderCount={visibleProviders.length}
        appConfig={appConfig}
        isSettingsOpen={isSettingsOpen}
        toggleSettings={toggleSettings}
        closeSettings={closeSettings}
        onToggleCollapseAll={toggleCollapseAll}
        allCollapsed={allCollapsed}
        onUpdateAllProviders={updateAllProviders}
        isUpdatingProviders={isUpdatingProviders}
      />
      {content}
    </div>
  );
}
