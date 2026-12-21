'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

export function PageFade({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFirstRender = useRef(true);

  useEffect(() => {
    isFirstRender.current = false;
  }, []);

  return (
    <div key={pathname} className={isFirstRender.current ? undefined : 'page-fade'}>
      {children}
    </div>
  );
}