import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AdminRoute, ManagerRoute } from './components/AdminRoute'
import { AppLayout } from './components/AppLayout'
import { LoginPage } from './pages/LoginPage'
import { HomePage } from './pages/HomePage'
import { ProfilePage } from './pages/ProfilePage'
import { UsersAdminPage } from './pages/admin/UsersAdminPage'
import { PagesAdminPage } from './pages/admin/PagesAdminPage'
import { RolesAdminPage } from './pages/admin/RolesAdminPage'
import { PermissionsAdminPage } from './pages/admin/PermissionsAdminPage'
import { VehicleCategories } from './pages/admin/VehicleCategories'
import { VehicleModels } from './pages/admin/VehicleModels'
import { Vehicles } from './pages/admin/Vehicles'
import { LocationsPage } from './pages/admin/LocationsPage'
import { HomeBannersPage } from './pages/admin/HomeBannersPage'
import { CustomersPage } from './pages/admin/CustomersPage'
import { CustomerDocumentsPage } from './pages/admin/CustomerDocumentsPage'
import { BookingsPage } from './pages/admin/BookingsPage'
import { RentalContractPrintPage } from './pages/admin/RentalContractPrintPage'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/profile" element={<ProfilePage />} />

                <Route element={<AdminRoute />}>
                  <Route path="/admin/users" element={<UsersAdminPage />} />
                  <Route path="/admin/pages" element={<PagesAdminPage />} />
                  <Route path="/admin/roles" element={<RolesAdminPage />} />
                  <Route path="/admin/permissions" element={<PermissionsAdminPage />} />
                  <Route path="/catalog/vehicle-categories" element={<VehicleCategories />} />
                  <Route path="/catalog/vehicle-models" element={<VehicleModels />} />
                  <Route path="/catalog/vehicles" element={<Vehicles />} />
                  <Route path="/catalog/locations" element={<LocationsPage />} />
                  <Route path="/catalog/home-banners" element={<HomeBannersPage />} />
                </Route>

                <Route element={<ManagerRoute />}>
                  <Route path="/ops/customers" element={<CustomersPage />} />
                  <Route path="/ops/customer-documents" element={<CustomerDocumentsPage />} />
                  <Route path="/ops/bookings" element={<BookingsPage />} />
                  <Route path="/ops/bookings/:id/contract" element={<RentalContractPrintPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
