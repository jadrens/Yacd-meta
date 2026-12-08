import * as React from 'react';

import { THEME_ICONS } from '~/components/shared/ThemeIcons';
import { Tooltip } from '~/components/shared/Tooltip';
import { t } from '~/misc/i18n';
import { getTheme, switchTheme, THEMES } from '~/store/app';
import { connect } from '~/store/StateProvider';
import { DispatchFn, State } from '~/store/types';

import s from './ThemeSwitcher.module.scss';

export function ThemeSwitcherImpl({ theme, dispatch }: { theme: string; dispatch: DispatchFn }) {
  const Icon = THEME_ICONS[theme] ?? THEME_ICONS.dark;
  const themeIcon = <Icon key={theme} size={24} className={s.icon} />;

  const onChange = React.useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => dispatch(switchTheme(e.target.value)),
    [dispatch],
  );

  return (
    <Tooltip label={t('switch_theme')} aria-label={'switch theme'}>
      <div className={s.themeSwitchContainer}>
        <span className={s.iconWrapper}>{themeIcon}</span>
        <select onChange={onChange} value={theme} aria-label={t('switch_theme')}>
          {THEMES.map((name) => (
            <option key={name} value={name}>
              {t(`theme_${name}`)}
            </option>
          ))}
        </select>
      </div>
    </Tooltip>
  );
}

const mapState = (s: State) => ({ theme: getTheme(s) });
export const ThemeSwitcher = connect(mapState)(ThemeSwitcherImpl);
