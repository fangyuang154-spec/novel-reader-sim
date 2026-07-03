import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import InputPage from './pages/InputPage';
import SimulationLivePage from './pages/SimulationLivePage';
import DashboardPage from './pages/DashboardPage';
import ReportPage from './pages/ReportPage';
import { ROUTES } from './constants';

function App(): JSX.Element {
  return (
    <Layout>
      <Routes>
        <Route path={ROUTES.input} element={<InputPage />} />
        <Route path={ROUTES.live} element={<SimulationLivePage />} />
        <Route path={ROUTES.dashboard} element={<DashboardPage />} />
        <Route path={ROUTES.report} element={<ReportPage />} />
      </Routes>
    </Layout>
  );
}

export default App;
