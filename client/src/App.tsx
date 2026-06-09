import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import FixturesPage from './pages/FixturesPage';
import WallChartPage from './pages/WallChartPage';
import MatchDetailPage from './pages/MatchDetailPage';

const pageVariants = {
  initial:  { opacity: 0, y: 16 },
  animate:  { opacity: 1, y: 0 },
  exit:     { opacity: 0, y: -12 },
};

const pageTransition = { duration: 0.28, ease: 'easeInOut' };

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
              transition={pageTransition}
            >
              <Routes location={location}>
                <Route path="/" element={<Navigate to="/fixtures" replace />} />
                <Route path="/fixtures" element={<FixturesPage />} />
                <Route path="/wallchart" element={<WallChartPage />} />
                <Route path="/match/:id" element={<MatchDetailPage />} />
                {/* Catch /live in case of old bookmarks */}
                <Route path="/live" element={<Navigate to="/fixtures" replace />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer />
      </div>
    </>
  );
}
