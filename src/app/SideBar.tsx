import cx from 'clsx';
import * as React from 'react';
import {
  MdArticle,
  MdLink,
  MdOutlineArticle,
  MdOutlinePublic,
  MdOutlineSettings,
  MdPublic,
  MdSettings,
} from 'react-icons/md';
import { Link, useLocation } from 'react-router-dom';

import { BackendSwitcher } from '~/components/backend/BackendSwitcher';
import { ThemeSwitcher } from '~/components/shared/ThemeSwitcher';
import { useVersion } from '~/hooks/useVersion';
import { t } from '~/misc/i18n';
import {
  getClashAPIConfig,
  getClashAPIConfigs,
  getSelectedClashAPIConfigIndex,
  selectClashAPIConfig,
} from '~/store/app';
import { openModal } from '~/store/modals';
import { connect } from '~/store/StateProvider';
import type { ClashAPIConfigWithAddedAt, DispatchFn, State } from '~/store/types';
import { ClashAPIConfig } from '~/types';

import s from './SideBar.module.scss';

type Props = {
  dispatch: DispatchFn;
  apiConfig: ClashAPIConfig;
  apiConfigs: ClashAPIConfigWithAddedAt[];
  selectedIndex: number;
};

// M3：未选中用描边图标，选中换成实心
const icons = {
  globe: [MdOutlinePublic, MdPublic],
  file: [MdOutlineArticle, MdArticle],
  settings: [MdOutlineSettings, MdSettings],
  link: [MdLink, MdLink],
};

const SideBarRow = React.memo(function SideBarRow({
  isActive,
  to,
  iconId,
  labelText,
}: SideBarRowProps) {
  const Comp = icons[iconId][isActive ? 1 : 0];
  const className = cx(s.row, isActive ? s.rowActive : null);
  return (
    <Link to={to} className={className} aria-current={isActive ? 'page' : undefined}>
      <span className={s.indicator}>
        <Comp />
      </span>
      <div className={s.label}>{labelText}</div>
    </Link>
  );
});

interface SideBarRowProps {
  isActive: boolean;
  to: string;
  iconId: keyof typeof icons;
  labelText: string;
}

const pages: Array<Omit<SideBarRowProps, 'isActive'>> = [
  {
    to: '/proxies',
    iconId: 'globe',
    labelText: 'Proxies',
  },
  {
    to: '/connections',
    iconId: 'link',
    labelText: 'Conns',
  },
  {
    to: '/logs',
    iconId: 'file',
    labelText: 'Logs',
  },
  {
    to: '/configs',
    iconId: 'settings',
    labelText: 'Config',
  },
];

const mapState = (s: State) => ({
  apiConfig: getClashAPIConfig(s),
  apiConfigs: getClashAPIConfigs(s),
  selectedIndex: getSelectedClashAPIConfigIndex(s),
});

export default connect(mapState)(SideBar);

function SideBar(props: Props) {
  const location = useLocation();

  const version = useVersion(props.apiConfig);
  return (
    <div className={s.root}>
      <div className={version.meta && version.premium ? s.logo_singbox : s.logo_meta} />
      <BackendSwitcher
        apiConfigs={props.apiConfigs}
        selectedIndex={props.selectedIndex}
        onSelect={(config) => props.dispatch(selectClashAPIConfig(config))}
        onManage={() => props.dispatch(openModal('apiConfig'))}
      />
      <nav className={s.rows}>
        {pages.map(({ to, iconId, labelText }) => (
          <SideBarRow
            key={to}
            to={to}
            isActive={location.pathname === to}
            iconId={iconId}
            labelText={t(labelText)}
          />
        ))}
      </nav>
      <div className={s.footer}>
        <ThemeSwitcher />
      </div>
    </div>
  );
}
