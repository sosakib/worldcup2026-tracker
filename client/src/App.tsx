import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ErrorBoundary from './components/layout/ErrorBoundary';
import FixturesPage from './pages/FixturesPage';
import ResultsPage from './pages/ResultsPage';
import WallChartPage from './pages/WallChartPage';
import MatchDetailPage from './pages/MatchDetailPage';

// Enter rises gently; exit is a faster plain fade (exits stay subtler than
// enters, and the tool never makes the user wait for choreography).
const pageVariants = {
  initial:  { opacity: 0, y: 8 },
  animate:  { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } },
  exit:     { opacity: 0, transition: { duration: 0.15, ease: 'easeIn' } },
};

export default function App() {
  const location = useLocation();

  return (
    <>
      {/* Fixed animated mesh gradient behind everything */}
      <div className="mesh-bg" aria-hidden="true" />

      <div className="min-h-dvh flex flex-col">
        <Navbar />
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <ErrorBoundary>
                <Routes location={location}>
                  <Route path="/" element={<Navigate to="/fixtures" replace />} />
                  <Route path="/fixtures" element={<FixturesPage />} />
                  <Route path="/results" element={<ResultsPage />} />
                  <Route path="/wallchart" element={<WallChartPage />} />
                  <Route path="/match/:id" element={<MatchDetailPage />} />
                  {/* Catch /live in case of old bookmarks */}
                  <Route path="/live" element={<Navigate to="/fixtures" replace />} />
                </Routes>
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer />
      </div>
    </>
  );
}
