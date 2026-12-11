import { lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';

// Home ships in the main bundle; every other page is fetched when first visited.
const Work = lazy(() => import('./pages/Work'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const LetsTalk = lazy(() => import('./pages/LetsTalk'));
const Games = lazy(() => import('./pages/Games'));
const AIJobMatchingPlatform = lazy(() => import('./pages/projects/AIJobMatchingPlatform'));
const NeuroCareAI = lazy(() => import('./pages/projects/NeuroCareAI'));
const MastersoftErp = lazy(() => import('./pages/projects/MastersoftErp'));
const ErpDesignSystem = lazy(() => import('./pages/projects/ErpDesignSystem'));
const PetrolPumpErp = lazy(() => import('./pages/projects/PetrolPumpErp'));
const NotFound = lazy(() => import('./pages/NotFound'));
// const SmartHealthcareAccessPlatform = lazy(() => import('./pages/projects/SmartHealthcareAccessPlatform'));
// const AIGovernmentServicePlatform = lazy(() => import('./pages/projects/AIGovernmentServicePlatform'));

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="work" element={<Work />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="lets-talk" element={<LetsTalk />} />
          <Route path="games" element={<Games />} />
          {/* <Route path="projects/smart-healthcare-access-platform" element={<SmartHealthcareAccessPlatform />} /> */}
          <Route path="projects/ai-job-matching-platform" element={<AIJobMatchingPlatform />} />
          {/* <Route path="projects/ai-government-service-platform" element={<AIGovernmentServicePlatform />} /> */}
          <Route path="projects/neurocare-ai" element={<NeuroCareAI />} />
          <Route path="projects/mastersoft-erp" element={<MastersoftErp />} />
          <Route path="projects/erp-design-system" element={<ErpDesignSystem />} />
          <Route path="projects/petrol-pump-erp" element={<PetrolPumpErp />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
