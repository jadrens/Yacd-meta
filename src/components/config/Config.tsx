import cx from 'clsx';
import * as React from 'react';
import type { IconType } from 'react-icons';
import {
  MdAltRoute,
  MdCheck,
  MdDashboard,
  MdLan,
  MdLayers,
  MdOutlineDns,
  MdOutlineMemory,
  MdOutlinePalette,
  MdOutlinePublic,
  MdOutlineRouter,
  MdOutlineSubject,
  MdOutlineTouchApp,
  MdRefresh,
  MdRestartAlt,
  MdSettingsEthernet,
  MdTravelExplore,
  MdVpnLock,
} from 'react-icons/md';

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
import { LOG_LEVEL_ICONS, MODE_ICONS } from '~/components/shared/LevelIcons';
import { SegmentedControl, SegmentedOption } from '~/components/shared/SegmentedControl';
import Switch from '~/components/shared/SwitchThemed';
import { THEME_ICONS } from '~/components/shared/ThemeIcons';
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
import { ACCENTS, switchAccent, switchTheme, THEMES } from '~/store/app';
import { useStoreActions } from '~/store/StateProvider';
import { ClashGeneralConfig, DispatchFn } from '~/store/types';
import { ClashAPIConfig } from '~/types';

import s0 from './Config.module.scss';

const YACD_REPO_URL = 'https://github.com/metacubex/yacd';

/** 选项都很少（4、5 个），分段按钮一下就能选中，比下拉框少点一次 */
function toSegments(
  options: SelectOption[],
  icons?: Record<string, IconType>,
): SegmentedOption<string>[] {
  return options.map(([value, label]) => {
    const Icon = icons?.[value.toLowerCase()];
    return {
      value,
      label: Icon ? (
        <span className={s0.segLabel}>
          <Icon size={16} aria-hidden />
          {label}
        </span>
      ) : (
        label
      ),
    };
  });
}

/** 名称和开关并排的一项，几项挤在同一行里，不再各占一格 */
function ToggleItem({
  icon,
  label,
  name,
  checked,
  onChange,
}: {
  icon?: React.ReactNode;
  label: string;
  name?: string;
  checked?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className={s0.toggleItem}>
      <span className={s0.toggleLabel}>
        {icon}
        {label}
      </span>
      <Switch name={name} checked={checked} onChange={onChange} />
    </label>
  );
}

const ARROW_STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** 强调色单选组：和原生 radio 一样只占一个 Tab 位，方向键切换并选中 */
function AccentSwatches({
  accent,
  onChange,
}: {
  accent: string;
  onChange: (name: string) => void;
}) {
  const groupRef = React.useRef<HTMLDivElement>(null);
  const current = Math.max(
    0,
    ACCENTS.findIndex((a) => a.name === accent),
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Alt+← / → 是浏览器的后退前进，带修饰键的方向键都留给浏览器
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const step = ARROW_STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (current + step + ACCENTS.length) % ACCENTS.length;
    onChange(ACCENTS[next].name);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };

  return (
    // 焦点落在选中的那个 radio 上（roving tabindex），组本身不需要可聚焦
    // oxlint-disable-next-line jsx-a11y/interactive-supports-focus
    <div
      ref={groupRef}
      className={s0.swatches}
      role="radiogroup"
      aria-label={t('accent_color')}
      onKeyDown={onKeyDown}
    >
      {ACCENTS.map(({ name, color }, i) => {
        const selected = accent === name;
        return (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={i === current ? 0 : -1}
            aria-label={t(`accent_${name}`)}
            title={t(`accent_${name}`)}
            className={cx(s0.swatch, { [s0.swatchSelected]: selected })}
            style={{ '--swatch': color } as React.CSSProperties}
            onClick={() => onChange(name)}
          >
            <MdCheck size={18} className={s0.swatchCheck} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}

type Props = {
  dispatch: DispatchFn;
  configs: ClashGeneralConfig;
  apiConfig: ClashAPIConfig;
  theme: string;
  accent: string;
};

export default function Config({ dispatch, configs, apiConfig, theme, accent }: Props) {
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

          <div className={s0.sectionWrap}>
            <div>
              <div className={s0.label}>
                <MdAltRoute size={16} aria-hidden />
                Mode
              </div>
              <SegmentedControl
                className={s0.segmentFit}
                options={toSegments(
                  configState['mode-list']
                    ? configState['mode-list'].map((value) => [value, value])
                    : MODE_OPTIONS,
                  MODE_ICONS,
                )}
                value={configState['mode-list'] ? configState.mode : configState.mode.toLowerCase()}
                onChange={(value) => handleInputOnChange({ name: 'mode', value })}
                label="Mode"
              />
            </div>

            <div>
              <div className={s0.label}>
                <MdOutlineSubject size={16} aria-hidden />
                Log Level
              </div>
              <SegmentedControl
                className={s0.segmentFit}
                options={toSegments(LOG_LEVEL_OPTIONS, LOG_LEVEL_ICONS)}
                value={configState['log-level'].toLowerCase()}
                onChange={(value) => handleInputOnChange({ name: 'log-level', value })}
                label="Log Level"
              />
            </div>
          </div>

          <div className={s0.toggles}>
            {(version.meta && version.premium) || (
              <ToggleItem
                icon={<MdLan size={18} aria-hidden />}
                label={t('allow_lan')}
                name="allow-lan"
                checked={configState['allow-lan']}
                onChange={(value) => handleInputOnChange({ name: 'allow-lan', value })}
              />
            )}
            {version.meta && !version.premium && (
              <ToggleItem
                icon={<MdTravelExplore size={18} aria-hidden />}
                label={t('tls_sniffing')}
                name="sniffing"
                checked={configState['sniffing']}
                onChange={(value) => handleInputOnChange({ name: 'sniffing', value })}
              />
            )}
          </div>
        </div>

        <div className={s0.card}>
          <div className={s0.sectionTitle}>
            <MdOutlinePalette size={20} />
            {t('appearance')}
          </div>
          <div className={s0.sectionWrap}>
            <div>
              <div className={s0.label}>{t('theme')}</div>
              <SegmentedControl
                className={s0.segmentFit}
                options={THEMES.map((name) => {
                  const Icon = THEME_ICONS[name];
                  return {
                    value: name,
                    label: (
                      <span className={s0.segLabel}>
                        <Icon size={16} aria-hidden />
                        {t(`theme_${name}`)}
                      </span>
                    ),
                  };
                })}
                value={theme}
                onChange={(value) => dispatch(switchTheme(value))}
                label={t('theme')}
              />
            </div>
            <div>
              <div className={s0.label}>{t('accent_color')}</div>
              <AccentSwatches accent={accent} onChange={(name) => dispatch(switchAccent(name))} />
            </div>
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
                    icon={<MdVpnLock size={18} aria-hidden />}
                    label={t('enable_tun_device')}
                    checked={configState['tun']?.enable}
                    onChange={(value) => handleInputOnChange({ name: 'enable', value })}
                  />
                </div>
                <div className={s0.section}>
                  <div>
                    <div className={s0.label}>
                      <MdLayers size={16} aria-hidden />
                      TUN IP Stack
                    </div>
                    <SegmentedControl
                      className={s0.segmentFit}
                      options={toSegments(TUN_STACK_OPTIONS)}
                      value={configState.tun?.stack?.toLowerCase() ?? ''}
                      onChange={(value) => handleInputOnChange({ name: 'stack', value })}
                      label="TUN IP Stack"
                    />
                  </div>
                  <div>
                    <div className={s0.label}>
                      <MdOutlineRouter size={16} aria-hidden />
                      Device Name
                    </div>
                    <Input
                      name="device name"
                      value={configState.tun?.device}
                      onChange={handleInputOnBlur}
                    />
                  </div>
                  <div>
                    <div className={s0.label}>
                      <MdSettingsEthernet size={16} aria-hidden />
                      Interface Name
                    </div>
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
                    <div className={s0.label}>
                      <MdOutlineMemory size={16} aria-hidden />
                      {coreMeta.name}
                    </div>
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
                    <div className={s0.label}>
                      <MdDashboard size={16} aria-hidden />
                      Yacd
                    </div>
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
                  <div className={s0.label}>
                    <MdRefresh size={16} aria-hidden />
                    Reload
                  </div>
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
                    <div className={s0.label}>
                      <MdOutlinePublic size={16} aria-hidden />
                      GEO Databases
                    </div>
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
                  <div className={s0.label}>
                    <MdOutlineDns size={16} aria-hidden />
                    FakeIP
                  </div>
                  <Button
                    start={<Trash2 size={16} />}
                    label={t('flush_fake_ip_pool')}
                    isLoading={runningAction === 'flushFakeIP'}
                    disabled={runningAction !== null}
                    onClick={() => handleManagementAction('flushFakeIP')}
                  />
                </div>
                <div>
                  <div className={s0.label}>
                    <MdOutlineDns size={16} aria-hidden />
                    DNS
                  </div>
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
                    <div className={s0.label}>
                      <MdRestartAlt size={16} aria-hidden />
                      Restart
                    </div>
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
                <div className={s0.label}>
                  <MdDashboard size={16} aria-hidden />
                  Yacd
                </div>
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
              <div className={s0.label}>
                <MdOutlineTouchApp size={16} aria-hidden />
                Action
              </div>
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
