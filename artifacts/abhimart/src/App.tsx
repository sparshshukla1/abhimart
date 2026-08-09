import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/NotFound';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { CustomerLayout } from '@/components/layout/CustomerLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Suspense, lazy } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

const queryClient = new QueryClient();

// Customer Pages
const Home = lazy(() => import('@/pages/Home'));
const Products = lazy(() => import('@/pages/Products'));
const ProductDetail = lazy(() => import('@/pages/ProductDetail'));
const Cart = lazy(() => import('@/pages/Cart'));
const Wishlist = lazy(() => import('@/pages/Wishlist'));
const Checkout = lazy(() => import('@/pages/Checkout'));
const Orders = lazy(() => import('@/pages/Orders'));
const OrderDetail = lazy(() => import('@/pages/OrderDetail'));
const Invoice = lazy(() => import('@/pages/Invoice'));
const Profile = lazy(() => import('@/pages/Profile'));
const Addresses = lazy(() => import('@/pages/Addresses'));
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));

// Admin Pages
const Dashboard = lazy(() => import('@/pages/admin/Dashboard'));
const AdminProducts = lazy(() => import('@/pages/admin/AdminProducts'));
const AdminCategories = lazy(() => import('@/pages/admin/AdminCategories'));
const AdminOrders = lazy(() => import('@/pages/admin/AdminOrders'));
const AdminUsers = lazy(() => import('@/pages/admin/AdminUsers'));
const AdminCoupons = lazy(() => import('@/pages/admin/AdminCoupons'));
const AdminBanners = lazy(() => import('@/pages/admin/AdminBanners'));
const AdminInventory = lazy(() => import('@/pages/admin/AdminInventory'));
const AdminAnalytics = lazy(() => import('@/pages/admin/AdminAnalytics'));
const AdminReviews = lazy(() => import('@/pages/admin/AdminReviews'));
const AdminNotifications = lazy(() => import('@/pages/admin/AdminNotifications'));
const AdminSettings = lazy(() => import('@/pages/admin/AdminSettings'));

const PageLoader = () => (
  <div className="flex-1 w-full h-[50vh] flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <Skeleton className="h-12 w-12 rounded-full" />
      <div className="text-muted-foreground text-sm font-medium">Loading...</div>
    </div>
  </div>
);

function Router() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Switch>
        {/* Auth routes */}
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/forgot-password" component={ForgotPassword} />
        <Route path="/reset-password" component={ResetPassword} />

        {/* Customer routes */}
        <Route path="/">
          <CustomerLayout><Home /></CustomerLayout>
        </Route>
        <Route path="/products">
          <CustomerLayout><Products /></CustomerLayout>
        </Route>
        <Route path="/products/:id">
          <CustomerLayout><ProductDetail /></CustomerLayout>
        </Route>
        <Route path="/cart">
          <CustomerLayout><Cart /></CustomerLayout>
        </Route>
        <Route path="/wishlist">
          <CustomerLayout>
            <ProtectedRoute>
              <Wishlist />
            </ProtectedRoute>
          </CustomerLayout>
        </Route>
        <Route path="/checkout">
          <CustomerLayout>
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          </CustomerLayout>
        </Route>
        <Route path="/orders">
          <CustomerLayout>
            <ProtectedRoute>
              <Orders />
            </ProtectedRoute>
          </CustomerLayout>
        </Route>
        <Route path="/orders/:id">
          <CustomerLayout>
            <ProtectedRoute>
              <OrderDetail />
            </ProtectedRoute>
          </CustomerLayout>
        </Route>
        <Route path="/orders/:id/invoice">
          <ProtectedRoute>
            <Invoice />
          </ProtectedRoute>
        </Route>
        <Route path="/profile">
          <CustomerLayout>
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          </CustomerLayout>
        </Route>
        <Route path="/addresses">
          <CustomerLayout>
            <ProtectedRoute>
              <Addresses />
            </ProtectedRoute>
          </CustomerLayout>
        </Route>

        {/* Admin routes */}
        <Route path="/admin">
          <ProtectedRoute requireAdmin>
            <AdminLayout><Dashboard /></AdminLayout>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/products">
          <ProtectedRoute requireAdmin>
            <AdminLayout><AdminProducts /></AdminLayout>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/categories">
          <ProtectedRoute requireAdmin>
            <AdminLayout><AdminCategories /></AdminLayout>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/orders">
          <ProtectedRoute requireAdmin>
            <AdminLayout><AdminOrders /></AdminLayout>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/users">
          <ProtectedRoute requireAdmin>
            <AdminLayout><AdminUsers /></AdminLayout>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/coupons">
          <ProtectedRoute requireAdmin>
            <AdminLayout><AdminCoupons /></AdminLayout>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/banners">
          <ProtectedRoute requireAdmin><AdminLayout><AdminBanners /></AdminLayout></ProtectedRoute>
        </Route>
        <Route path="/admin/inventory">
          <ProtectedRoute requireAdmin><AdminLayout><AdminInventory /></AdminLayout></ProtectedRoute>
        </Route>
        <Route path="/admin/analytics">
          <ProtectedRoute requireAdmin><AdminLayout><AdminAnalytics /></AdminLayout></ProtectedRoute>
        </Route>
        <Route path="/admin/reviews">
          <ProtectedRoute requireAdmin><AdminLayout><AdminReviews /></AdminLayout></ProtectedRoute>
        </Route>
        <Route path="/admin/notifications">
          <ProtectedRoute requireAdmin><AdminLayout><AdminNotifications /></AdminLayout></ProtectedRoute>
        </Route>
        <Route path="/admin/settings">
          <ProtectedRoute requireAdmin><AdminLayout><AdminSettings /></AdminLayout></ProtectedRoute>
        </Route>

        {/* 404 Route */}
        <Route>
          <CustomerLayout><NotFound /></CustomerLayout>
        </Route>
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="abhimart-theme">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
