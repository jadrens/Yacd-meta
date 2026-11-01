import * as React from 'react';

import Button from '~/components/shared/Button';
import {
  Cpu,
  DownloadCloud,
  GitHub,
  LogOut,
  Monitor,
  RefreshCw,
  RotateCw,
  Settings,
  Tool,
  Trash2,
} from '~/components/shared/FeatherIcons';
import Input from '~/components/shared/Input';
import { SegmentedControl, SegmentedOption } from '~/components/shared/SegmentedControl';
import Switch from '~/components/shared/SwitchThemed';
import { t } from '~/misc/i18n';
import { useConfigPage } from '~/modules/config/hooks';
import {
  getBackendContent,
  getCoreVersionMeta,
  LOG_LEVEL_OPTIONS,
  MODE_OPTIONS,
  PORT_FIELDS,
  SelectOption,
  TUN_STACK_OPTIONS,
} from '~/modules/config/utils';
import { useStoreActions } from '~/store/StateProvider';
import { ClashGeneralConfig, DispatchFn } from '~/store/types';
import { ClashAPIConfig } from '~/types';

import s0 from './Config.module.scss';

const YACD_REPO_URL = 'https://github.com/metacubex/yacd';

/** 选项都很少（4、5 个），分段按钮一下就能选中，比下拉框少点一次 */
function toSegments(options: SelectOption[]): SegmentedOption<string>[] {
  return options.map(([value, label]) => ({ value, label }));
}

/** 名称和开关并排的一项，几项挤在同一行里，不再各占一格 */
function ToggleItem({
  label,
  name,
  checked,
  onChange,
}: {
  label: string;
  name?: string;
  checked?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className={s0.toggleItem}>
      <span>{label}</span>
      <Switch name={name} checked={checked} onChange={onChange} />
    </label>
  );
}

type Props = {
  dispatch: DispatchFn;
  configs: ClashGeneralConfig;
  apiConfig: ClashAPIConfig;
};

export default function Config({ dispatch, configs, apiConfig }: Props) {
  const { updateAppConfig } = useStoreActions();
  const {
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
    versionQuery: { data: version },
    coreUpdate,
  } = useConfigPage({
    apiConfig,
    configs,
    dispatch,
    updateAppConfig,
  });
  const coreMeta = getCoreVersionMeta(version);
  // 只有 mihomo 支持在线升级内核和面板；版本号跟着升级按钮走，其它内核的版本号放在当前后端里
  const canUpgrade = version.meta && !version.premium;

  return (
    <div>
      <div className={s0.root}>
        <div className={s0.card}>
          <div className={s0.sectionTitle}>
            <Settings size={20} />
            {t('general')}
          </div>
          {(version.meta && version.premium) || (
            <div className={s0.portGrid}>
              {PORT_FIELDS.map((f) =>
                configState[f.key] !== undefined ? (
                  <label key={f.key} className={s0.portField}>
                    <span className={s0.label}>{f.label}</span>
                    <Input
                      name={f.key}
                      className={s0.portInput}
                      inputMode="numeric"
                      value={configState[f.key]}
                      onChange={({ target: { name, value } }) =>
                        handleInputOnChange({ name, value })
                      }
                      onBlur={handleInputOnBlur}
                    />
                  </label>
                ) : null,
              )}
            </div>
          )}

          <div className={s0.section}>
            <div>
              <div className={s0.label}>Mode</div>
              <SegmentedControl
                className={s0.segmentFit}
                options={toSegments(
                  configState['mode-list']
                    ? configState['mode-list'].map((value) => [value, value])
                    : MODE_OPTIONS,
                )}
                value={configState['mode-list'] ? configState.mode : configState.mode.toLowerCase()}
                onChange={(value) => handleInputOnChange({ name: 'mode', value })}
                label="Mode"
              />
            </div>

            <div>
              <div className={s0.label}>Log Level</div>
              <SegmentedControl
                className={s0.segmentFit}
                options={toSegments(LOG_LEVEL_OPTIONS)}
                value={configState['log-level'].toLowerCase()}
                onChange={(value) => handleInputOnChange({ name: 'log-level', value })}
                label="Log Level"
              />
            </div>
          </div>

          <div className={s0.toggles}>
            {(version.meta && version.premium) || (
              <ToggleItem
                label={t('allow_lan')}
                name="allow-lan"
                checked={configState['allow-lan']}
                onChange={(value) => handleInputOnChange({ name: 'allow-lan', value })}
              />
            )}
            {version.meta && !version.premium && (
              <ToggleItem
                label={t('tls_sniffing')}
                name="sniffing"
                checked={configState['sniffing']}
                onChange={(value) => handleInputOnChange({ name: 'sniffing', value })}
              />
            )}
          </div>
        </div>

        {version.meta && (
          <>
            {version.premium || (
              <div className={s0.card}>
                <div className={s0.sectionTitle}>
                  <Cpu size={20} />
                  TUN
                </div>
                <div className={s0.toggles}>
                  <ToggleItem
                    label={t('enable_tun_device')}
                    checked={configState['tun']?.enable}
                    onChange={(value) => handleInputOnChange({ name: 'enable', value })}
                  />
                </div>
                <div className={s0.section}>
                  <div>
                    <div className={s0.label}>TUN IP Stack</div>
                    <SegmentedControl
                      className={s0.segmentFit}
                      options={toSegments(TUN_STACK_OPTIONS)}
                      value={configState.tun?.stack?.toLowerCase() ?? ''}
                      onChange={(value) => handleInputOnChange({ name: 'stack', value })}
                      label="TUN IP Stack"
                    />
                  </div>
                  <div>
                    <div className={s0.label}>Device Name</div>
                    <Input
                      name="device name"
                      value={configState.tun?.device}
                      onChange={handleInputOnBlur}
                    />
                  </div>
                  <div>
                    <div className={s0.label}>Interface Name</div>
                    <Input
                      name="interface name"
                      value={configState['interface-name'] || ''}
                      onChange={handleInputOnBlur}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className={s0.card}>
              <div className={s0.sectionTitle}>
                <Tool size={20} />
                {t('management')}
              </div>
              <div className={s0.section}>
                {canUpgrade && (
                  <div>
                    <div className={s0.label}>{coreMeta.name}</div>
                    {version.version ? (
                      <VersionLine version={version.version} link={coreMeta.link} />
                    ) : null}
                    {coreUpdate ? (
                      <a
                        className={s0.updateHint}
                        href={coreUpdate.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span className={s0.updateDot} />
                        {t('new_version_available', { version: coreUpdate.version })}
                      </a>
                    ) : null}
                    <div className={s0.buttonGroup}>
                      <Button
                        className={coreUpdate?.channel === 'release' ? s0.withUpdateDot : undefined}
                        start={<DownloadCloud size={16} />}
                        label={t('upgrade_core_release')}
                        isLoading={upgradingChannel === 'release'}
                        disabled={upgradingChannel !== null}
                        onClick={() => handleUpgradeCore('release')}
                      />
                      <Button
                        className={coreUpdate?.channel === 'alpha' ? s0.withUpdateDot : undefined}
                        start={<DownloadCloud size={16} />}
                        label={t('upgrade_core_alpha')}
                        isLoading={upgradingChannel === 'alpha'}
                        disabled={upgradingChannel !== null}
                        onClick={() => handleUpgradeCore('alpha')}
                      />
                    </div>
                  </div>
                )}
                {canUpgrade && (
                  <div>
                    <div className={s0.label}>Yacd</div>
                    <VersionLine version={__VERSION__} link={YACD_REPO_URL} />
                    <Button
                      start={<DownloadCloud size={16} />}
                      label={t('upgrade_ui')}
                      isLoading={isUpgradingUI}
                      disabled={isUpgradingUI}
                      onClick={handleUpgradeUI}
                    />
                  </div>
                )}
                <div>
                  <div className={s0.label}>Reload</div>
                  <Button
                    start={<RotateCw size={16} />}
                    label={t('reload_config_file')}
                    isLoading={runningAction === 'reload'}
                    disabled={runningAction !== null}
                    onClick={() => handleManagementAction('reload')}
                  />
                </div>
                {version.meta && !version.premium && (
                  <div>
                    <div className={s0.label}>GEO Databases</div>
                    <Button
                      start={<DownloadCloud size={16} />}
                      label={t('upgrade_geo')}
                      isLoading={runningAction === 'upgradeGeo'}
                      disabled={runningAction !== null}
                      onClick={() => handleManagementAction('upgradeGeo')}
                    />
                  </div>
                )}
                <div>
                  <div className={s0.label}>FakeIP</div>
                  <Button
                    start={<Trash2 size={16} />}
                    label={t('flush_fake_ip_pool')}
                    isLoading={runningAction === 'flushFakeIP'}
                    disabled={runningAction !== null}
                    onClick={() => handleManagementAction('flushFakeIP')}
                  />
                </div>
                <div>
                  <div className={s0.label}>DNS</div>
                  <Button
                    start={<RefreshCw size={16} />}
                    label={t('flush_dns_cache')}
                    isLoading={runningAction === 'flushDNS'}
                    disabled={runningAction !== null}
                    onClick={() => handleManagementAction('flushDNS')}
                  />
                </div>
                {version.meta && !version.premium && (
                  <div>
                    <div className={s0.label}>Restart</div>
                    <Button
                      start={<RotateCw size={16} />}
                      label={t('restart_core')}
                      isLoading={runningAction === 'restart'}
                      disabled={runningAction !== null}
                      onClick={() => handleManagementAction('restart')}
                    />
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        <div className={s0.card}>
          <div className={s0.sectionTitle}>
            <Monitor size={20} />
            {t('dashboard')}
          </div>
          <div className={s0.section}>
            {canUpgrade ? null : (
              <div>
                <div className={s0.label}>Yacd</div>
                <VersionLine version={__VERSION__} link={YACD_REPO_URL} />
              </div>
            )}

            <div>
              <div className={s0.label}>
                {t('current_backend')}
                <p>{getBackendContent(version) + apiConfig?.baseURL}</p>
              </div>
              {!canUpgrade && version.version ? (
                <VersionLine version={version.version} link={coreMeta.link} />
              ) : null}
              <div className={s0.label}>Action</div>
              <Button
                start={<LogOut size={16} />}
                label={t('switch_backend')}
                onClick={openAPIConfigModal}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function VersionLine({ version, link }: { version: string; link: string }) {
  return (
    <div className={s0.versionLine}>
      <span className={s0.mono}>{version}</span>
      <a
        className={s0.sourceLink}
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="GitHub"
      >
        <GitHub size={18} />
      </a>
    </div>
  );
}
