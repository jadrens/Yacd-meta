import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import * as React from 'react';

import type { UpgradeChannel } from '~/api/configs';
import * as logsApi from '~/api/logs';
import { fetchVersion, requestVersion } from '~/api/version';
import { useCoreUpdate } from '~/hooks/useCoreUpdate';
import { t } from '~/misc/i18n';
import { PROXIES_QUERY_KEY } from '~/modules/proxies/hooks';
import {
  fetchConfigs,
  flushDNSCache,
  flushFakeIPPool,
  reloadConfigFile,
  restartCore,
  updateConfigs,
  upgradeCore,
  upgradeGeo,
  upgradeUI,
} from '~/store/configs';
import { openModal } from '~/store/modals';
import { toast } from '~/store/toast';
import { ClashGeneralConfig, ClashTunConfig, DispatchFn } from '~/store/types';
import { unregisterAndReload } from '~/swRegistration';
import { ClashAPIConfig } from '~/types';

const { useCallback, useEffect, useRef, useState } = React;

// 面板更新成功后到自动刷新之间的间隔，够看清通知即可
const UI_RELOAD_DELAY_MS = 1500;
// 内核重启期间轮询 /version 的间隔和次数
const CORE_POLL_INTERVAL_MS = 1000;
const CORE_POLL_ATTEMPTS = 20;

type UpdateAppConfigFn = (name: string, value: unknown) => void;

async function waitForCore(apiConfig: ClashAPIConfig) {
  for (let i = 0; i < CORE_POLL_ATTEMPTS; i++) {
    await new Promise((resolve) => setTimeout(resolve, CORE_POLL_INTERVAL_MS));
    try {
      if ((await requestVersion(apiConfig)).ok) return true;
    } catch (err) {
      // 还没起来，接着等
    }
  }
  return false;
}

// 管理卡片里的一次性操作：按钮文案、成功/失败提示都从这里取；
// refresh 表示操作成功后内核状态变了要刷新界面，'restart' 要先等内核重启完
const MANAGEMENT_ACTIONS = {
  reload: {
    run: reloadConfigFile,
    successKey: 'reload_config_file_success',
    failedKey: 'reload_config_file_failed',
    refresh: 'now',
  },
  upgradeGeo: {
    run: upgradeGeo,
    successKey: 'upgrade_geo_success',
    failedKey: 'upgrade_geo_failed',
    refresh: 'now',
  },
  flushFakeIP: {
    run: flushFakeIPPool,
    successKey: 'flush_fake_ip_pool_success',
    failedKey: 'flush_fake_ip_pool_failed',
    refresh: null,
  },
  flushDNS: {
    run: flushDNSCache,
    successKey: 'flush_dns_cache_success',
    failedKey: 'flush_dns_cache_failed',
    refresh: null,
  },
  restart: {
    run: restartCore,
    successKey: 'restart_core_success',
    failedKey: 'restart_core_failed',
    refresh: 'restart',
  },
} as const;

export type ManagementAction = keyof typeof MANAGEMENT_ACTIONS;

function useConfigVersionQuery(apiConfig: ClashAPIConfig) {
  return useSuspenseQuery({
    queryKey: ['/version', apiConfig],
    queryFn: () => fetchVersion('/version', apiConfig),
  });
}

export function useConfigState(configs: ClashGeneralConfig) {
  const [configState, setConfigStateInternal] = useState(configs);
  const refConfigs = useRef(configs);

  useEffect(() => {
    if (refConfigs.current !== configs) {
      setConfigStateInternal(configs);
    }
    refConfigs.current = configs;
  }, [configs]);

  const setConfigState = useCallback((name: string, value: any) => {
    setConfigStateInternal((prev) => ({ ...prev, [name]: value }));
  }, []);

  const setTunConfigState = useCallback((name: string, value: any) => {
    setConfigStateInternal((prev) => ({
      ...prev,
      tun: { ...prev.tun, [name]: value } as ClashTunConfig,
    }));
  }, []);

  return {
    configState,
    setConfigState,
    setTunConfigState,
  };
}

export function useConfigPage({
  apiConfig,
  configs,
  dispatch,
  updateAppConfig,
}: {
  apiConfig: ClashAPIConfig;
  configs: ClashGeneralConfig;
  dispatch: DispatchFn;
  updateAppConfig: UpdateAppConfigFn;
}) {
  useEffect(() => {
    dispatch(fetchConfigs(apiConfig));
  }, [apiConfig, dispatch]);

  const { configState, setConfigState, setTunConfigState } = useConfigState(configs);
  const versionQuery = useConfigVersionQuery(apiConfig);
  const coreUpdate = useCoreUpdate(apiConfig);

  const openAPIConfigModal = useCallback(() => {
    dispatch(openModal('apiConfig'));
  }, [dispatch]);

  const handleInputOnChange = useCallback(
    ({ name, value }: { name: string; value: any }) => {
      switch (name) {
        case 'mode':
        case 'log-level':
        case 'allow-lan':
        case 'sniffing':
          setConfigState(name, value);
          dispatch(updateConfigs(apiConfig, { [name]: value }));
          if (name === 'log-level') {
            logsApi.reconnect({ ...apiConfig, logLevel: value });
          }
          break;
        case 'mitm-port':
        case 'redir-port':
        case 'socks-port':
        case 'mixed-port':
        case 'port':
          if (value !== '') {
            const num = parseInt(value, 10);
            if (num < 0 || num > 65535) return;
          }
          setConfigState(name, value);
          break;
        case 'enable':
        case 'stack':
          setTunConfigState(name, value);
          dispatch(updateConfigs(apiConfig, { tun: { [name]: value } }));
          break;
        default:
          return;
      }
    },
    [apiConfig, dispatch, setConfigState, setTunConfigState],
  );

  const handleInputOnBlur = useCallback(
    (
      e:
        | React.FocusEvent<HTMLSelectElement | HTMLInputElement>
        | React.ChangeEvent<HTMLSelectElement | HTMLInputElement>,
    ) => {
      const { name, value } = e.target;

      switch (name) {
        case 'port':
        case 'socks-port':
        case 'mixed-port':
        case 'redir-port':
        case 'mitm-port': {
          const num = parseInt(value, 10);
          if (num < 0 || num > 65535) return;
          dispatch(updateConfigs(apiConfig, { [name]: num }));
          break;
        }
        case 'latencyTestUrl':
          updateAppConfig(name, value);
          break;
        case 'device name':
        case 'interface name':
          break;
        default:
          throw new Error(`unknown input name ${name}`);
      }
    },
    [apiConfig, dispatch, updateAppConfig],
  );

  const queryClient = useQueryClient();

  // reload 之后代理组、节点都可能变了；只拉 /configs 的话代理页会继续显示旧缓存
  const invalidateCoreQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: [PROXIES_QUERY_KEY, apiConfig] });
    queryClient.invalidateQueries({ queryKey: ['/version', apiConfig] });
  }, [apiConfig, queryClient]);

  const refreshAfterRestart = useCallback(async () => {
    if (!(await waitForCore(apiConfig))) return;
    dispatch(fetchConfigs(apiConfig));
    invalidateCoreQueries();
  }, [apiConfig, dispatch, invalidateCoreQueries]);

  // 正在执行的管理操作，null 表示空闲；同一时刻只跑一个，其余按钮跟着禁用
  const [runningAction, setRunningAction] = useState<ManagementAction | null>(null);

  const handleManagementAction = useCallback(
    async (action: ManagementAction) => {
      if (runningAction !== null) return;
      const { run, successKey, failedKey, refresh } = MANAGEMENT_ACTIONS[action];
      setRunningAction(action);
      const result = await dispatch(run(apiConfig));
      setRunningAction(null);
      if (result.ok) {
        toast('success', t(successKey));
        if (refresh === 'now') invalidateCoreQueries();
        if (refresh === 'restart') refreshAfterRestart();
      } else {
        toast('error', t(failedKey, { message: result.message }));
      }
    },
    [apiConfig, dispatch, invalidateCoreQueries, refreshAfterRestart, runningAction],
  );

  // 正在更新的通道，null 表示空闲；同时用来给两个按钮做 loading / 互斥
  const [upgradingChannel, setUpgradingChannel] = useState<UpgradeChannel | null>(null);

  const handleUpgradeCore = useCallback(
    async (channel: UpgradeChannel) => {
      if (upgradingChannel !== null) return;
      setUpgradingChannel(channel);
      const result = await dispatch(upgradeCore(apiConfig, channel));
      setUpgradingChannel(null);
      if (result.ok) {
        toast('success', t('upgrade_core_success'));
        refreshAfterRestart();
      } else {
        toast('error', t('upgrade_core_failed', { message: result.message }));
      }
    },
    [apiConfig, dispatch, refreshAfterRestart, upgradingChannel],
  );

  const [isUpgradingUI, setIsUpgradingUI] = useState(false);

  const handleUpgradeUI = useCallback(async () => {
    if (isUpgradingUI) return;
    setIsUpgradingUI(true);
    const result = await dispatch(upgradeUI(apiConfig));
    setIsUpgradingUI(false);
    if (result.ok) {
      toast('success', t('upgrade_ui_success'));
      // 留一点时间让通知露个面，再带着清缓存整页刷新
      setTimeout(unregisterAndReload, UI_RELOAD_DELAY_MS);
    } else {
      toast('error', t('upgrade_ui_failed', { message: result.message }));
    }
  }, [apiConfig, dispatch, isUpgradingUI]);

  return {
    configState,
    openAPIConfigModal,
    handleInputOnChange,
    handleInputOnBlur,
    handleManagementAction,
    runningAction,
    handleUpgradeCore,
    upgradingChannel,
    handleUpgradeUI,
    isUpgradingUI,
    versionQuery,
    coreUpdate,
  };
}
