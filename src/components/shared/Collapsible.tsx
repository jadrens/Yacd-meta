import { domAnimation, LazyMotion, m } from 'framer-motion';
import React from 'react';

const { memo } = React;

const variantsCollpapsibleWrap = {
  initialOpen: {
    height: 'auto',
    opacity: 1,
    visibility: 'visible',
    transition: { duration: 0 },
  },
  open: {
    height: 'auto',
    opacity: 1,
    visibility: 'visible',
    transition: { duration: 0.3 },
  },
  closed: {
    height: 0,
    opacity: 0,
    visibility: 'hidden',
    overflowY: 'hidden',
    transition: { duration: 0.3 },
  },
};

const Collapsible = memo(({ children, isOpen }: { children: React.ReactNode; isOpen: boolean }) => {
  // 收起动画播完就卸掉内容：收起的代理组里照样挂着几百张节点卡片，
  // 白白参与每次渲染和布局。展开时内容和动画在同一次提交里回来
  const [hasContent, setHasContent] = React.useState(isOpen);
  if (isOpen && !hasContent) setHasContent(true);
  // 收起动画还没播完又展开时，迟到的 'closed' 完成回调不能把内容卸掉
  const isOpenRef = React.useRef(isOpen);
  isOpenRef.current = isOpen;
  const onAnimationComplete = React.useCallback((definition: unknown) => {
    if (definition === 'closed' && !isOpenRef.current) setHasContent(false);
  }, []);

  return (
    <LazyMotion features={domAnimation}>
      <m.div
        initial={isOpen ? 'initialOpen' : 'closed'}
        animate={isOpen ? 'open' : 'closed'}
        variants={variantsCollpapsibleWrap}
        style={{ overflow: 'hidden' }}
        onAnimationComplete={onAnimationComplete}
      >
        {hasContent ? children : null}
      </m.div>
    </LazyMotion>
  );
});

export default Collapsible;
