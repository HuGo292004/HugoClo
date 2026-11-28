// ============================================================
// App.jsx — Root with routing: / (Home) | /auth (Auth)
// ============================================================

import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import Header from './components/layout/Header/Header';
import Footer from './components/layout/Footer/Footer';
import HomePage from './pages/HomePage/HomePage';
import AuthPage from './pages/AuthPage/AuthPage';
import ProductsPage from './pages/ProductsPage/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage/ProductDetailPage';
import CartPage from './pages/CartPage/CartPage';
import MenPage from './pages/MenPage/MenPage';
import WomenPage from './pages/WomenPage/WomenPage';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import AdminDashboard from './pages/AdminPage/AdminDashboard';
import AdminProductsPage from './pages/AdminPage/AdminProductsPage';
import AdminOrdersPage from './pages/AdminPage/AdminOrdersPage';
import AdminUsersPage from './pages/AdminPage/AdminUsersPage';
import AdminSettingsPage from './pages/AdminPage/AdminSettingsPage';
import PrivateAdminRoute from './components/PrivateAdminRoute';
import PrivateUserRoute from './components/PrivateUserRoute';
import CheckoutPage from './pages/CheckoutPage/CheckoutPage';
import OrderSuccessPage from './pages/OrderSuccessPage/OrderSuccessPage';
import MyOrdersPage from './pages/MyOrdersPage/MyOrdersPage';
import ProfilePage from './pages/ProfilePage/ProfilePage';
import WishlistPage from './pages/WishlistPage/WishlistPage';
import { WishlistProvider } from './context/WishlistContext';
import SalePage from './pages/SalePage/SalePage';
import ScrollToTop from './components/ScrollToTop';
import './index.css';

const antdTheme = {
  token: {
    colorPrimary: '#1a1a1a',
    colorLink:    '#1a1a1a',
    fontFamily:   "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    borderRadius: 8,
    colorBorder:  '#e5e5e5',
  },
};

/* ── Layout wrapper for pages that need the full site header/footer ── */
const MainLayout = ({ children }) => (
  <PrivateUserRoute>
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pt-[108px]" id="main-content" role="main">
        {children}
      </main>
      <Footer />
    </div>
  </PrivateUserRoute>
);

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <ConfigProvider theme={antdTheme} locale={viVN}>
            <Routes>
            {/* Home — full header + footer */}
            <Route
              path="/"
              element={
                <MainLayout>
                  <HomePage />
                </MainLayout>
              }
            />

            {/* Auth — minimal header, no site nav */}
            <Route path="/auth" element={<PrivateUserRoute><AuthPage /></PrivateUserRoute>} />

            {/* Products listing */}
            <Route
              path="/products"
              element={
                <MainLayout>
                  <ProductsPage />
                </MainLayout>
              }
            />

            {/* Product detail */}
            <Route
              path="/products/:id"
              element={
                <MainLayout>
                  <ProductDetailPage />
                </MainLayout>
              }
            />

            {/* Men */}
            <Route
              path="/men"
              element={
                <MainLayout>
                  <MenPage />
                </MainLayout>
              }
            />

            {/* Women */}
            <Route
              path="/women"
              element={
                <MainLayout>
                  <WomenPage />
                </MainLayout>
              }
            />

            {/* Cart */}
            <Route
              path="/cart"
              element={
                <MainLayout>
                  <CartPage />
                </MainLayout>
              }
            />

            {/* Admin — riêng biệt, không dùng MainLayout */}
            <Route
              path="/admin"
              element={
                <PrivateAdminRoute>
                  <AdminDashboard />
                </PrivateAdminRoute>
              }
            />

            {/* Admin Products */}
            <Route
              path="/admin/products"
              element={
                <PrivateAdminRoute>
                  <AdminProductsPage />
                </PrivateAdminRoute>
              }
            />

            {/* Admin Orders */}
            <Route
              path="/admin/orders"
              element={
                <PrivateAdminRoute>
                  <AdminOrdersPage />
                </PrivateAdminRoute>
              }
            />

            {/* Admin Customers */}
            <Route
              path="/admin/customers"
              element={
                <PrivateAdminRoute>
                  <AdminUsersPage />
                </PrivateAdminRoute>
              }
            />

            {/* Admin Settings */}
            <Route
              path="/admin/settings"
              element={
                <PrivateAdminRoute>
                  <AdminSettingsPage />
                </PrivateAdminRoute>
              }
            />

            {/* Checkout */}
            <Route
              path="/checkout"
              element={
                <PrivateUserRoute>
                  <MainLayout>
                    <CheckoutPage />
                  </MainLayout>
                </PrivateUserRoute>
              }
            />

            {/* Order Success */}
            <Route
              path="/order-success"
              element={
                <MainLayout>
                  <OrderSuccessPage />
                </MainLayout>
              }
            />

            {/* My Orders */}
            <Route
              path="/my-orders"
              element={
                <PrivateUserRoute>
                  <MainLayout>
                    <MyOrdersPage />
                  </MainLayout>
                </PrivateUserRoute>
              }
            />

            {/* Profile */}
            <Route
              path="/profile"
              element={
                <PrivateUserRoute>
                  <MainLayout>
                    <ProfilePage />
                  </MainLayout>
                </PrivateUserRoute>
              }
            />

            {/* Wishlist */}
            <Route
              path="/wishlist"
              element={
                <PrivateUserRoute>
                  <MainLayout>
                    <WishlistPage />
                  </MainLayout>
                </PrivateUserRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<MainLayout><HomePage /></MainLayout>} />

            {/* Sale */}
            <Route
              path="/sale"
              element={
                <MainLayout>
                  <SalePage />
                </MainLayout>
              }
            />
            </Routes>
            </ConfigProvider>
          </WishlistProvider>
        </CartProvider>
    </AuthProvider>
  </BrowserRouter>
  );
}

export default App;
