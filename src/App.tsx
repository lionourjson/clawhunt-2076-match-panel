import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import CandidatesPage from './pages/CandidatesPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/match/sd/:id/candidates" element={<CandidatesPage />} />
        <Route path="*" element={<Navigate to="/match/sd/SD-2048/candidates" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
