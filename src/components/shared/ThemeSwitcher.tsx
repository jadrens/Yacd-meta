import * as React from 'react';
import { MdBrightnessAuto, MdOutlineDarkMode, MdOutlineLightMode } from 'react-icons/md';

import { Tooltip } from '~/components/shared/Tooltip';
import { t } from '~/misc/i18n';
import { getTheme, switchTheme } from '~/store/app';
import { connect } from '~/store/StateProvider';
import { DispatchFn, State } from '~/store/types';

import s from './ThemeSwitcher.module.scss';

export function ThemeSwitcherImpl({ theme, dispatch }: { theme: string; dispatch: DispatchFn }) {
  const themeIcon = React.useMemo(() => {
    switch (theme) {
      case 'dark':
        return <MdOutlineDarkMode key="dark" size={24} className={s.icon} />;
      case 'auto':
        return <MdBrightnessAuto key="auto" size={24} className={s.icon} />;
      case 'light':
        return <MdOutlineLightMode key="light" size={24} className={s.icon} />;
      default:
        console.assert(false, 'Unknown theme');
        return <MdOutlineDarkMode key="dark" size={24} className={s.icon} />;
    }
  }, [theme]);

  const onChange = React.useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => dispatch(switchTheme(e.target.value)),
    [dispatch],
  );

  return (
    <Tooltip label={t('switch_theme')} aria-label={'switch theme'}>
      <div className={s.themeSwitchContainer}>
        <span className={s.iconWrapper}>{themeIcon}</span>
        <select onChange={onChange} value={theme} aria-label={t('switch_theme')}>
          <option value="auto">Auto</option>
          <option value="dark">Dark</option>
          <option value="light">Light</option>
        </select>
      </div>
    </Tooltip>
  );
}

const mapState = (s: State) => ({ theme: getTheme(s) });
export const ThemeSwitcher = connect(mapState)(ThemeSwitcherImpl);
