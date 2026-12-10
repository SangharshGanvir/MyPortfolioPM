import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import { applyPageMeta } from '../utils/pageMeta';

// Shown inside the page area (header and footer stay put) while a page's code downloads.
const PageFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-label="Loading page">
    <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
  </div>
);

const Layout = () => {
  const location = useLocation();
  const isProjectPage = location.pathname.startsWith('/projects/');

  useEffect(() => {
    applyPageMeta(location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main id="main-content" className="flex-grow pt-16">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer isProjectPage={isProjectPage} />
    </div>
  );
};

export default Layout;
