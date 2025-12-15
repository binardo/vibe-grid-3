import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { GridLibrary } from './pages/GridLibrary';
import { GridScreen } from './pages/GridScreen';
import { useGridStore } from './store/gridStore';
import { apiService } from './services/api';
import { cellExecutor } from './services/cellExecutor';

function App() {
  const { setStrategies, setWatchlist } = useGridStore();

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [strategies, watchlist] = await Promise.all([
          apiService.getStrategies(),
          apiService.getWatchlist(),
        ]);
        setStrategies(strategies);
        setWatchlist(watchlist);
      } catch (error) {
        console.error('Failed to load initial data:', error);
      }
    };

    loadInitialData();
    cellExecutor.start();

    return () => {
      cellExecutor.stop();
    };
  }, [setStrategies, setWatchlist]);

  return (
    <div 
      className="min-h-screen bg-desk"
      style={{
        backgroundImage: 'url(/assets/background.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<GridLibrary />} />
          <Route path="/grid/:gridId" element={<GridScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
