import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AdminAccountsPage from './pages/admin/AdminAccountsPage';
import SuccessionPage from './pages/admin/SuccessionPage';
import ApartmentsPage from './pages/apartments/ApartmentsPage';
import ResidentsPage from './pages/residents/ResidentsPage';
import ResidentChangesPage from './pages/residents/ResidentChangesPage';
import ResidenceRecordsPage from './pages/residents/ResidenceRecordsPage';
import FeeCatalogPage from './pages/fees/FeeCatalogPage';
import FeePeriodBillingPage from './pages/fees/FeePeriodBillingPage';
import PaymentCollectionPage from './pages/payments/PaymentCollectionPage';
import PaymentHistoryPage from './pages/payments/PaymentHistoryPage';
import VehiclesPage from './pages/vehicles/VehiclesPage';
import ParkingFeesPage from './pages/vehicles/ParkingFeesPage';
import ServiceFeesPage from './pages/services/ServiceFeesPage';
import GlobalSearchPage from './pages/search/GlobalSearchPage';
import FeeStatisticsPage from './pages/statistics/FeeStatisticsPage';
import ContributionStatisticsPage from './pages/statistics/ContributionStatisticsPage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/statistics/fees" replace />} />
      {/* UC05 - UC11 */}
      <Route path="/admin-accounts" element={<AdminAccountsPage />} />
      <Route path="/succession" element={<SuccessionPage />} />
      {/* UC12 - UC19 */}
      <Route path="/apartments" element={<ApartmentsPage />} />
      <Route path="/residents" element={<ResidentsPage />} />
      <Route path="/resident-changes" element={<ResidentChangesPage />} />
      <Route path="/residence-records" element={<ResidenceRecordsPage />} />
      {/* UC20 - UC23 */}
      <Route path="/fees" element={<FeeCatalogPage />} />
      <Route path="/fee-periods" element={<FeePeriodBillingPage />} />
      {/* UC24 - UC25 */}
      <Route path="/payments/collect" element={<PaymentCollectionPage />} />
      <Route path="/payments/history" element={<PaymentHistoryPage />} />
      {/* UC26 - UC29 */}
      <Route path="/vehicles" element={<VehiclesPage />} />
      <Route path="/parking-fees" element={<ParkingFeesPage />} />
      {/* UC30 - UC32 */}
      <Route path="/service-fees" element={<ServiceFeesPage />} />
      {/* UC33 - UC35 */}
      <Route path="/search" element={<GlobalSearchPage />} />
      <Route path="/statistics/fees" element={<FeeStatisticsPage />} />
      <Route path="/statistics/contributions" element={<ContributionStatisticsPage />} />
      {/* Fallback */}
      <Route path="*" element={<Navigate to="/statistics/fees" replace />} />
    </Routes>
  );
}
