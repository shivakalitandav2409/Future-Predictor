import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BirthProvider } from './lib/birthContext';
import { PublicLayout } from './components/Layout';
import { LoadingSpinner } from './components/ui/Primitives';

const HomePage = lazy(() => import('./pages/HomePage'));
const KundliPage = lazy(() => import('./pages/KundliPage'));
const AIAstrologerPage = lazy(() => import('./pages/AIAstrologerPage'));
const HoroscopePage = lazy(() => import('./pages/HoroscopePage'));
const PanchangPage = lazy(() => import('./pages/PanchangPage'));
const MatchingPage = lazy(() => import('./pages/MatchingPage'));
const ToolsPage = lazy(() => import('./pages/ToolsPage'));

export function App() {
  return (
    <BirthProvider>
      <BrowserRouter>
        <Suspense fallback={<LoadingSpinner label="Loading cosmic workspace..." />}>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/kundli" element={<KundliPage />} />
              <Route path="/ai-astrologer" element={<AIAstrologerPage />} />
              <Route path="/horoscope" element={<HoroscopePage />} />
              <Route path="/panchang" element={<PanchangPage />} />
              <Route path="/matching" element={<MatchingPage />} />
              <Route path="/tools" element={<ToolsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </BirthProvider>
  );
}

export default App;
