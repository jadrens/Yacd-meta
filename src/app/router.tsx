import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, RouteObject, Routes, useRoutes } from 'react-router-dom';

import SideBar from '~/app/SideBar';
import { Head } from '~/components/shared/Head';
import Loading from '~/components/shared/Loading';

import styles from '../App.module.scss';
import ProxiesPage from '../pages/ProxiesPage';

import APIDiscoveryContainer from './APIDiscoveryContainer';

// 代理页是落地页，跟主包一起走；其余页面按路由拆包，首屏不用解析它们
const BackendPage = lazy(() => import('../pages/BackendPage'));
const ConfigPage = lazy(() => import('../pages/ConfigPage'));
const ConnectionsPage = lazy(() => import('../pages/ConnectionsPage'));
const LogsPage = lazy(() => import('../pages/LogsPage'));
const StyleGuidePage = lazy(() => import('../pages/StyleGuidePage'));

const routes = [
  { path: '/', element: <Navigate to="/proxies" replace /> },
  { path: '/connections', element: <ConnectionsPage /> },
  { path: '/configs', element: <ConfigPage /> },
  { path: '/logs', element: <LogsPage /> },
  { path: '/proxies', element: <ProxiesPage /> },
  import.meta.env.DEV ? { path: '/style', element: <StyleGuidePage /> } : false,
  // 已删掉的页面（如 /rules）的旧书签回到代理页，不留白屏
  { path: '*', element: <Navigate to="/proxies" replace /> },
].filter(Boolean) as RouteObject[];

function DashboardRouter() {
  return (
    <>
      <APIDiscoveryContainer />
      <SideBar />
      {/* 单独的 Suspense：页面数据还在加载（比如刚切到一个不通的后端）时侧边栏仍可操作 */}
      <div className={styles.content}>
        <Suspense fallback={<Loading />}>{useRoutes(routes)}</Suspense>
      </div>
    </>
  );
}

export function AppRouter() {
  return (
    <div className={styles.app}>
      <Head />
      <Suspense fallback={<Loading />}>
        <HashRouter>
          <Routes>
            <Route path="/backend" element={<BackendPage />} />
            <Route path="*" element={<DashboardRouter />} />
          </Routes>
        </HashRouter>
      </Suspense>
    </div>
  );
}
