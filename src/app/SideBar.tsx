import cx from 'clsx';
import * as React from 'react';
import { FileText, Globe, Link2, Settings } from 'react-feather';
import { Link, useLocation } from 'react-router-dom';

import { ThemeSwitcher } from '~/components/shared/ThemeSwitcher';
import { useVersion } from '~/hooks/useVersion';
import { t } from '~/misc/i18n';
import { getClashAPIConfig } from '~/store/app';
import { connect } from '~/store/StateProvider';
import type { State } from '~/store/types';
import { ClashAPIConfig } from '~/types';

import s from './SideBar.module.scss';

type Props = { apiConfig: ClashAPIConfig };

const icons = {
  globe: Globe,
  file: FileText,
  settings: Settings,
  link: Link2,
};

const SideBarRow = React.memo(function SideBarRow({
  isActive,
  to,
  iconId,
  labelText,
}: SideBarRowProps) {
  const Comp = icons[iconId];
  const className = cx(s.row, isActive ? s.rowActive : null);
  return (
    <Link to={to} className={className}>
      <Comp />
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
});

export default connect(mapState)(SideBar);

function SideBar(props: Props) {
  const location = useLocation();

  const version = useVersion(props.apiConfig);
  return (
    <div className={s.root}>
      <div className={version.meta && version.premium ? s.logo_singbox : s.logo_meta} />
      <div className={s.rows}>
        {pages.map(({ to, iconId, labelText }) => (
          <SideBarRow
            key={to}
            to={to}
            isActive={location.pathname === to}
            iconId={iconId}
            labelText={t(labelText)}
          />
        ))}
      </div>
      <div className={s.footer}>
        <ThemeSwitcher />
      </div>
    </div>
  );
}
