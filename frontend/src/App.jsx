import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { CartProvider } from './features/cart/CartContext.jsx';
import { AuthProvider, ProtectedRoute } from './features/admin/AuthProvider.jsx';
import { TableSessionProvider } from './features/table/TableSessionContext.jsx';
import Layout from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
const Home = lazy(() => import('./pages/Home.jsx'));
const Menu = lazy(() => import('./pages/Menu.jsx'));
const Events = lazy(() => import('./pages/Events.jsx'));
const Gallery = lazy(() => import('./pages/Gallery.jsx'));
const Visit = lazy(() => import('./pages/Visit.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const OrderStatus = lazy(() => import('./pages/OrderStatus.jsx'));
const TableEntry = lazy(() => import('./pages/TableEntry.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
// Halaman admin dimuat terpisah supaya pengunjung publik tidak ikut mengunduhnya.
const Login = lazy(() => import('./pages/admin/Login.jsx'));
const AdminKasir = lazy(() => import('./pages/admin/AdminKasir.jsx'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders.jsx'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings.jsx'));
const AdminTables = lazy(() => import('./pages/admin/AdminTables.jsx'));
const TablePrint = lazy(() => import('./pages/admin/TablePrint.jsx'));
const AdminMenus = lazy(() => import('./pages/admin/AdminMenus.jsx'));
const AdminEvents = lazy(() => import('./pages/admin/AdminEvents.jsx'));
const AdminGallery = lazy(() => import('./pages/admin/AdminGallery.jsx'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const AdminChatLogs = lazy(() => import('./pages/admin/AdminChatLogs.jsx'));

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-roast" aria-busy="true">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-sand border-t-transparent" />
      <span className="sr-only">Memuat halaman</span>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <TableSessionProvider>
      <CartProvider>
        <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Public Routes with Layout (Navbar, Footer, CartDrawer, ChatWidget) */}
          <Route
            path="/"
            element={
              <Layout>
                <Landing />
              </Layout>
            }
          />
          <Route
            path="/beranda"
            element={
              <Layout>
                <Home />
              </Layout>
            }
          />
          <Route
            path="/menu"
            element={
              <Layout>
                <Menu />
              </Layout>
            }
          />
          <Route
            path="/events"
            element={
              <Layout>
                <Events />
              </Layout>
            }
          />
          <Route
            path="/galeri"
            element={
              <Layout>
                <Gallery />
              </Layout>
            }
          />
          <Route
            path="/kunjungi"
            element={
              <Layout>
                <Visit />
              </Layout>
            }
          />
          <Route
            path="/checkout"
            element={
              <Layout>
                <Checkout />
              </Layout>
            }
          />
          <Route
            path="/meja/:code"
            element={
              <Layout>
                <TableEntry />
              </Layout>
            }
          />
          <Route
            path="/order/:code"
            element={
              <Layout>
                <OrderStatus />
              </Layout>
            }
          />

          {/* Admin Routes */}
          <Route path="/adminhimar/login" element={<Login />} />
          <Route path="/adminhimar" element={<Navigate to="/adminhimar/orders" replace />} />
          <Route
            path="/adminhimar/kasir"
            element={
              <ProtectedRoute>
                <AdminKasir />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adminhimar/pengaturan"
            element={
              <ProtectedRoute>
                <AdminSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adminhimar/orders"
            element={
              <ProtectedRoute>
                <AdminOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adminhimar/meja"
            element={
              <ProtectedRoute>
                <AdminTables />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adminhimar/meja/cetak"
            element={
              <ProtectedRoute>
                <TablePrint />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adminhimar/menus"
            element={
              <ProtectedRoute>
                <AdminMenus />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adminhimar/events"
            element={
              <ProtectedRoute>
                <AdminEvents />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adminhimar/galeri"
            element={
              <ProtectedRoute>
                <AdminGallery />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adminhimar/dashboard"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adminhimar/chat-logs"
            element={
              <ProtectedRoute>
                <AdminChatLogs />
              </ProtectedRoute>
            }
          />

          {/* 404 Fallback */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </CartProvider>
      </TableSessionProvider>
    </AuthProvider>
  );
}

export default App;
