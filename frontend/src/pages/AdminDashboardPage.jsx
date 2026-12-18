import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const DONUT_COLORS = ['#1B4D3E', '#A3E635', '#F97316', '#94A3B8', '#0EA5E9'];

const STATUS_BADGE = {
  pending: 'bg-slate-100 text-slate-600',
  processing: 'bg-amber-100 text-amber-700',
  shipped: 'bg-sky-100 text-sky-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-rose-100 text-rose-600'
};

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [orderFilter, setOrderFilter] = useState('all');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState({
    category_id: '',
    product_name: '',
    price: '',
    stock_quantity: '',
    image_url: '',
    description: ''
  });

  const [categoryForm, setCategoryForm] = useState({
    category_name: '',
    description: ''
  });

  const adminUser = useMemo(() => {
    try {
      return (
        JSON.parse(localStorage.getItem('user')) || {
          full_name: 'Le Vu Hai',
          email: 'admin@fishinggear.vn'
        }
      );
    } catch {
      return { full_name: 'Le Vu Hai', email: 'admin@fishinggear.vn' };
    }
  }, []);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        axios.get(`${API_BASE}/products`),
        axios.get(`${API_BASE}/categories`)
      ]);

      const fetchedProducts = prodRes.data || [];
      const fetchedCategories = catRes.data || [];
      setProducts(fetchedProducts);
      setCategories(fetchedCategories);

      if (!editingProductId && fetchedCategories.length > 0 && !productForm.category_id) {
        setProductForm((prev) => ({
          ...prev,
          category_id: fetchedCategories[0].category_id
        }));
      }

      let fetchedOrders = [];
      try {
        const orderRes = await axios.get(`${API_BASE}/orders/all`, getAuthHeaders());
        fetchedOrders = orderRes.data || [];
      } catch {
        const fallbackRes = await axios.get(`${API_BASE}/orders`, getAuthHeaders());
        fetchedOrders = fallbackRes.data || [];
      }
      setOrders(fetchedOrders);

      let fetchedReviews = [];
      try {
        const revRes = await axios.get(`${API_BASE}/reviews/admin/all`, getAuthHeaders());
        fetchedReviews = revRes.data || [];
      } catch {
        try {
          const fallbackRevRes = await axios.get(`${API_BASE}/reviews`);
          fetchedReviews = fallbackRevRes.data || [];
        } catch {
          fetchedReviews = [];
        }
      }
      setReviews(fetchedReviews);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // --- Tính toán KPI thực tế ---
  const kpiStats = useMemo(() => {
    const validOrders = orders.filter((o) => o.order_status !== 'cancelled');
    const totalSales = validOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    const avgOrderValue = validOrders.length > 0 ? totalSales / validOrders.length : 0;
    return {
      totalSales,
      avgOrderValue,
      totalOrders: orders.length,
      validCount: validOrders.length
    };
  }, [orders]);

  // --- Dữ liệu biểu đồ cột doanh thu theo tháng ---
  const monthlyRevenueData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const totals = new Array(12).fill(0);

    orders
      .filter((o) => o.order_status !== 'cancelled')
      .forEach((o) => {
        const date = o.created_at ? new Date(o.created_at) : new Date();
        const m = date.getMonth();
        totals[m] += Number(o.total_amount || 0);
      });

    return months.map((name, idx) => ({
      month: name,
      revenue: Number(totals[idx].toFixed(2))
    }));
  }, [orders]);

  // --- Dữ liệu biểu đồ Donut theo danh mục sản phẩm ---
  const categoryBreakdown = useMemo(() => {
    if (categories.length === 0) return [];
    const totalInventoryValue = products.reduce(
      (sum, p) => sum + Number(p.price || 0) * Math.max(1, Number(p.stock_quantity || 1)),
      0
    );

    return categories.slice(0, 5).map((cat, idx) => {
      const catProducts = products.filter((p) => Number(p.category_id) === Number(cat.category_id));
      const catStockValue = catProducts.reduce(
        (sum, p) => sum + Number(p.price || 0) * Math.max(1, Number(p.stock_quantity || 1)),
        0
      );
      const shareRatio = totalInventoryValue > 0 ? catStockValue / totalInventoryValue : 0;
      const estimatedSales = kpiStats.totalSales > 0 ? kpiStats.totalSales * shareRatio : catStockValue;

      return {
        name: cat.category_name,
        count: catProducts.length,
        amount: Number(estimatedSales.toFixed(2)),
        color: DONUT_COLORS[idx % DONUT_COLORS.length]
      };
    });
  }, [categories, products, kpiStats.totalSales]);

  // --- Xử lý CRUD Sản phẩm ---
  const resetProductForm = () => {
    setEditingProductId(null);
    setProductForm({
      category_id: categories.length > 0 ? categories[0].category_id : '',
      product_name: '',
      price: '',
      stock_quantity: '',
      image_url: '',
      description: ''
    });
  };

  const handleEditProduct = (product) => {
    setEditingProductId(product.product_id);
    setProductForm({
      category_id: product.category_id,
      product_name: product.product_name,
      price: product.price,
      stock_quantity: product.stock_quantity,
      image_url: product.image_url || '',
      description: product.description || ''
    });
    setActiveTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingProductId) {
        await axios.put(`${API_BASE}/products/${editingProductId}`, productForm, getAuthHeaders());
        alert('Product updated successfully.');
      } else {
        await axios.post(`${API_BASE}/products`, productForm, getAuthHeaders());
        alert('Product published successfully.');
      }
      resetProductForm();
      fetchDashboardData();
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to save product.');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Confirm removal of this product from inventory?')) return;
    try {
      const res = await axios.delete(`${API_BASE}/products/${productId}`, getAuthHeaders());
      if (editingProductId === productId) resetProductForm();
      alert(res.data?.message || 'Product removed.');
      fetchDashboardData();
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to remove product.');
    }
  };

  // --- Xử lý CRUD Danh mục ---
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/categories`, categoryForm, getAuthHeaders());
      setCategoryForm({ category_name: '', description: '' });
      alert('Category created successfully.');
      fetchDashboardData();
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to create category.');
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    if (!window.confirm('Confirm deletion of this category?')) return;
    try {
      await axios.delete(`${API_BASE}/categories/${categoryId}`, getAuthHeaders());
      fetchDashboardData();
    } catch (error) {
      alert(error.response?.data?.message || 'Cannot delete category with assigned products.');
    }
  };

  // --- Xử lý Trạng thái Đơn hàng ---
  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      await axios.patch(
        `${API_BASE}/orders/${orderId}/status`,
        { order_status: newStatus },
        getAuthHeaders()
      );
      fetchDashboardData();
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to update order status.');
    }
  };

  // --- Xử lý Xóa Đánh giá ---
  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Confirm deletion of this customer review?')) return;
    try {
      await axios.delete(`${API_BASE}/reviews/${reviewId}`, getAuthHeaders());
      setReviews((prev) => prev.filter((r) => r.review_id !== reviewId));
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to delete review.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // --- Lọc dữ liệu theo ô tìm kiếm trên Topbar ---
  const filteredProducts = products.filter(
    (p) =>
      p.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredOrders = orders.filter((o) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (o.order_code || '').toLowerCase().includes(q) ||
      (o.shipping_name || o.full_name || '').toLowerCase().includes(q) ||
      (o.email || '').toLowerCase().includes(q) ||
      (o.shipping_address || '').toLowerCase().includes(q);
    const matchesStatus = orderFilter === 'all' || o.order_status === orderFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredReviews = reviews.filter((r) => {
    const q = searchTerm.toLowerCase();
    return (
      (r.product_name || '').toLowerCase().includes(q) ||
      (r.full_name || '').toLowerCase().includes(q) ||
      (r.email || '').toLowerCase().includes(q) ||
      (r.comment || '').toLowerCase().includes(q)
    );
  });

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', badge: null },
    { id: 'products', label: 'Products', badge: products.length },
    { id: 'categories', label: 'Categories', badge: categories.length },
    { id: 'orders', label: 'Orders', badge: orders.length },
    { id: 'reviews', label: 'Reviews', badge: reviews.length }
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between py-6 px-4">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-3 mb-8">
          <div className="w-9 h-9 rounded-xl bg-[#1B4D3E] text-white flex items-center justify-center font-bold text-lg shadow-sm">
            ⚓
          </div>
          <div>
            <p className="font-bold text-slate-900 text-base leading-tight">Fishing Gear</p>
            <p className="text-[11px] text-slate-400 font-medium">Admin Workspace</p>
          </div>
        </div>

        {/* Main Navigation */}
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
          Menu
        </p>
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#D9F99D] text-[#14532D] font-semibold shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== null && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      isActive ? 'bg-[#1B4D3E] text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Secondary Links */}
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mt-8 mb-3">
          Other
        </p>
        <div className="space-y-1.5">
          <Link
            to="/"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
          >
            <span>Storefront View</span>
            <span className="text-xs text-slate-400">↗</span>
          </Link>
          <Link
            to="/reviews"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
          >
            <span>Public Reviews</span>
            <span className="text-xs text-slate-400">↗</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
        <p className="text-xs font-semibold text-slate-800">Database Connected</p>
        <p className="text-[11px] text-slate-500 mt-0.5">TiDB Cloud · MySQL Compatible</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex text-slate-800">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r border-slate-200/80 shrink-0">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 bg-white h-full z-10 shadow-xl">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Open menu"
            >
              ☰
            </button>
            <div className="relative flex-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search orders, products, customers, reviews..."
                className="w-full bg-[#F6F7F9] border border-transparent focus:border-slate-300 focus:bg-white rounded-xl pl-4 pr-4 py-2 text-sm outline-none transition"
              />
            </div>
          </div>

          {/* Admin Profile */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#1B4D3E] text-white flex items-center justify-center text-sm font-bold">
              {(adminUser.full_name || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block text-right">
              <p className="text-sm font-semibold text-slate-900 leading-tight">
                {adminUser.full_name || 'Le Vu Hai'}
              </p>
              <p className="text-xs text-slate-400">{adminUser.email || 'Administrator'}</p>
            </div>
          </div>
        </header>

        {/* Workspace Body */}
        <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Page Title & Quick Action */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 capitalize">{activeTab}</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Fishing Gear Ecommerce Website · Real-time Store Management
              </p>
            </div>
            {activeTab !== 'products' && (
              <button
                type="button"
                onClick={() => {
                  resetProductForm();
                  setActiveTab('products');
                }}
                className="bg-[#1B4D3E] hover:bg-[#143d30] text-white text-sm font-medium px-4 py-2 rounded-xl transition shadow-xs"
              >
                + Add Equipment
              </button>
            )}
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl p-12 text-center text-sm text-slate-500 border border-slate-200/70">
              Loading store telemetry...
            </div>
          ) : (
            <>
              {/* ==================== TAB 1: DASHBOARD OVERVIEW ==================== */}
              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  {/* 3 KPI Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-2xs">
                      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Sales total</span>
                        <span>•••</span>
                      </div>
                      <div className="mt-4 flex items-end justify-between">
                        <p className="text-2xl font-bold text-slate-900">
                          ${kpiStats.totalSales.toFixed(2)}
                        </p>
                        <div className="text-right">
                          <span className="text-xs font-semibold text-emerald-600">
                            ↑ {kpiStats.validCount} active
                          </span>
                          <p className="text-[11px] text-slate-400">Completed & pending</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-2xs">
                      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Average order value</span>
                        <span>•••</span>
                      </div>
                      <div className="mt-4 flex items-end justify-between">
                        <p className="text-2xl font-bold text-slate-900">
                          ${kpiStats.avgOrderValue.toFixed(2)}
                        </p>
                        <div className="text-right">
                          <span className="text-xs font-semibold text-emerald-600">
                            Per transaction
                          </span>
                          <p className="text-[11px] text-slate-400">Excludes cancelled</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-2xs">
                      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Total orders</span>
                        <span>•••</span>
                      </div>
                      <div className="mt-4 flex items-end justify-between">
                        <p className="text-2xl font-bold text-slate-900">{kpiStats.totalOrders}</p>
                        <div className="text-right">
                          <span className="text-xs font-semibold text-emerald-600">
                            {products.length} SKUs
                          </span>
                          <p className="text-[11px] text-slate-400">In active catalog</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Charts Row: Revenue Analytics + Category Distribution Donut */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-200/70 shadow-2xs">
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-base font-bold text-slate-900">Revenue analytics</h2>
                        <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-lg">
                          Yearly ▾
                        </span>
                      </div>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={monthlyRevenueData} barSize={20}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                            <XAxis
                              dataKey="month"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: '#94A3B8', fontSize: 12 }}
                            />
                            <YAxis
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: '#94A3B8', fontSize: 12 }}
                              tickFormatter={(v) => `$${v}`}
                            />
                            <Tooltip
                              cursor={{ fill: '#F8FAFC' }}
                              contentStyle={{
                                borderRadius: '12px',
                                border: '1px solid #E2E8F0',
                                fontSize: '12px'
                              }}
                            />
                            <Bar dataKey="revenue" fill="#1B4D3E" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-200/70 shadow-2xs flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-slate-900">Sales by category</h2>
                        <span className="text-xs text-slate-400">•••</span>
                      </div>

                      <div className="h-44 my-2">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={categoryBreakdown}
                              dataKey="amount"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={45}
                              outerRadius={70}
                              paddingAngle={3}
                            >
                              {categoryBreakdown.map((entry, idx) => (
                                <Cell key={idx} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value) => `$${Number(value).toFixed(2)}`} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="grid grid-cols-12 text-slate-400 font-medium pb-1 border-b border-slate-100">
                          <span className="col-span-6">Category</span>
                          <span className="col-span-2 text-right">SKUs</span>
                          <span className="col-span-4 text-right">Value</span>
                        </div>
                        {categoryBreakdown.map((item, idx) => (
                          <div key={idx} className="grid grid-cols-12 items-center text-slate-700">
                            <span className="col-span-6 flex items-center gap-2 truncate font-medium">
                              <span
                                className="w-2.5 h-2.5 rounded-xs shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="truncate">{item.name}</span>
                            </span>
                            <span className="col-span-2 text-right text-slate-500">{item.count}</span>
                            <span className="col-span-4 text-right font-semibold text-slate-900">
                              ${item.amount.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Recent Orders Table */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200/70 shadow-2xs">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base font-bold text-slate-900">Recent orders</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="text-xs font-semibold text-[#1B4D3E] hover:underline"
                      >
                        Manage all →
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="bg-[#F6F7F9] text-slate-500 text-xs font-medium">
                            <th className="px-4 py-3 rounded-l-xl">Order Code</th>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Customer</th>
                            <th className="px-4 py-3">Paid</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 rounded-r-xl text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredOrders.slice(0, 6).map((order) => {
                            const orderKey = order.order_id || order.id;
                            const isPaid =
                              order.payment_status === 'paid' ||
                              order.payment_method === 'bank_transfer';
                            return (
                              <tr key={orderKey} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3.5 font-semibold text-slate-900">
                                  {order.order_code || `#${orderKey}`}
                                </td>
                                <td className="px-4 py-3.5 text-slate-500 text-xs">
                                  {order.created_at
                                    ? new Date(order.created_at).toLocaleDateString('en-CA')
                                    : '—'}
                                </td>
                                <td className="px-4 py-3.5 text-slate-700 font-medium">
                                  <p>{order.shipping_name || order.full_name || 'Customer'}</p>
                                  {order.email && (
                                    <p className="text-[11px] text-slate-400">{order.email}</p>
                                  )}
                                </td>
                                <td className="px-4 py-3.5">
                                  <span
                                    className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                                      isPaid
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : 'bg-amber-100 text-amber-700'
                                    }`}
                                  >
                                    {isPaid ? 'Yes' : 'No'}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5">
                                  <select
                                    value={order.order_status}
                                    onChange={(e) =>
                                      handleOrderStatusChange(orderKey, e.target.value)
                                    }
                                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border-0 cursor-pointer outline-none ${
                                      STATUS_BADGE[order.order_status] || 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    <option value="pending">Pending</option>
                                    <option value="processing">Processing</option>
                                    <option value="shipped">Shipped</option>
                                    <option value="delivered">Delivered</option>
                                    <option value="cancelled">Cancelled</option>
                                  </select>
                                </td>
                                <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                                  ${Number(order.total_amount).toFixed(2)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== TAB 2: PRODUCTS CRUD ==================== */}
              {activeTab === 'products' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Add / Edit Form */}
                  <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-200/70 shadow-2xs h-fit">
                    <h2 className="text-base font-bold text-slate-900 mb-4">
                      {editingProductId ? 'Edit Equipment' : 'Add New Equipment'}
                    </h2>
                    <form onSubmit={handleProductSubmit} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">
                          Category
                        </label>
                        <select
                          value={productForm.category_id}
                          onChange={(e) =>
                            setProductForm({ ...productForm, category_id: e.target.value })
                          }
                          className="w-full bg-[#F6F7F9] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-[#1B4D3E]"
                          required
                        >
                          {categories.map((cat) => (
                            <option key={cat.category_id} value={cat.category_id}>
                              {cat.category_name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">
                          Equipment Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Shimano Stradic FL 3000"
                          value={productForm.product_name}
                          onChange={(e) =>
                            setProductForm({ ...productForm, product_name: e.target.value })
                          }
                          className="w-full bg-[#F6F7F9] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-[#1B4D3E]"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">
                            Price (USD)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={productForm.price}
                            onChange={(e) =>
                              setProductForm({ ...productForm, price: e.target.value })
                            }
                            className="w-full bg-[#F6F7F9] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-[#1B4D3E]"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">
                            Stock Qty
                          </label>
                          <input
                            type="number"
                            min="0"
                            placeholder="10"
                            value={productForm.stock_quantity}
                            onChange={(e) =>
                              setProductForm({ ...productForm, stock_quantity: e.target.value })
                            }
                            className="w-full bg-[#F6F7F9] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-[#1B4D3E]"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">
                          Image URL
                        </label>
                        <input
                          type="text"
                          placeholder="/images/reels/shimano.jpg or https://..."
                          value={productForm.image_url}
                          onChange={(e) =>
                            setProductForm({ ...productForm, image_url: e.target.value })
                          }
                          className="w-full bg-[#F6F7F9] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-[#1B4D3E]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">
                          Description
                        </label>
                        <textarea
                          rows="3"
                          placeholder="Key specs, drag power, material..."
                          value={productForm.description}
                          onChange={(e) =>
                            setProductForm({ ...productForm, description: e.target.value })
                          }
                          className="w-full bg-[#F6F7F9] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-[#1B4D3E]"
                        />
                      </div>

                      <div className="flex gap-2 pt-1">
                        <button
                          type="submit"
                          className="flex-1 bg-[#1B4D3E] hover:bg-[#143d30] text-white text-sm font-semibold py-2.5 rounded-xl transition"
                        >
                          {editingProductId ? 'Update Equipment' : 'Publish Equipment'}
                        </button>
                        {editingProductId && (
                          <button
                            type="button"
                            onClick={resetProductForm}
                            className="px-4 py-2.5 rounded-xl text-sm font-medium bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  </div>

                  {/* Product Inventory Table */}
                  <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-200/70 shadow-2xs">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base font-bold text-slate-900">
                        Active Inventory ({filteredProducts.length})
                      </h2>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="bg-[#F6F7F9] text-slate-500 text-xs font-medium">
                            <th className="px-4 py-3 rounded-l-xl">Product</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Price</th>
                            <th className="px-4 py-3">Stock</th>
                            <th className="px-4 py-3 rounded-r-xl text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredProducts.length === 0 ? (
                            <tr>
                              <td colSpan="5" className="px-4 py-8 text-center text-slate-400 text-xs">
                                No matching products found.
                              </td>
                            </tr>
                          ) : (
                            filteredProducts.map((product) => (
                              <tr key={product.product_id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-3">
                                    {product.image_url ? (
                                      <img
                                        src={product.image_url}
                                        alt={product.product_name}
                                        className="w-11 h-11 rounded-lg object-contain border border-slate-100 bg-white p-1 shrink-0"
                                      />
                                    ) : (
                                      <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400 shrink-0">
                                        N/A
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <Link
                                        to={`/product/${product.product_id}`}
                                        className="font-semibold text-slate-900 hover:text-[#1B4D3E] hover:underline line-clamp-1"
                                      >
                                        {product.product_name}
                                      </Link>
                                      <p className="text-[11px] text-slate-400">
                                        ID #{product.product_id}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-slate-600 text-xs">
                                  {product.category_name || '—'}
                                </td>
                                <td className="px-4 py-3 font-semibold text-slate-900">
                                  ${Number(product.price || 0).toFixed(2)}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                                      Number(product.stock_quantity) > 5
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : Number(product.stock_quantity) > 0
                                        ? 'bg-amber-100 text-amber-700'
                                        : 'bg-rose-100 text-rose-600'
                                    }`}
                                  >
                                    {product.stock_quantity}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => handleEditProduct(product)}
                                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(product.product_id)}
                                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                                  >
                                    Delete
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== TAB 3: CATEGORIES CRUD ==================== */}
              {activeTab === 'categories' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Add Category Form */}
                  <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-200/70 shadow-2xs h-fit">
                    <h2 className="text-base font-bold text-slate-900 mb-4">Add New Category</h2>
                    <form onSubmit={handleCategorySubmit} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">
                          Category Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Spinning Reels"
                          value={categoryForm.category_name}
                          onChange={(e) =>
                            setCategoryForm({ ...categoryForm, category_name: e.target.value })
                          }
                          className="w-full bg-[#F6F7F9] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-[#1B4D3E]"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">
                          Description
                        </label>
                        <textarea
                          rows="3"
                          placeholder="Short description for this equipment category..."
                          value={categoryForm.description}
                          onChange={(e) =>
                            setCategoryForm({ ...categoryForm, description: e.target.value })
                          }
                          className="w-full bg-[#F6F7F9] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-[#1B4D3E]"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-[#1B4D3E] hover:bg-[#143d30] text-white text-sm font-semibold py-2.5 rounded-xl transition"
                      >
                        Create Category
                      </button>
                    </form>
                  </div>

                  {/* Categories List */}
                  <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-200/70 shadow-2xs">
                    <h2 className="text-base font-bold text-slate-900 mb-4">
                      Categories ({categories.length})
                    </h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="bg-[#F6F7F9] text-slate-500 text-xs font-medium">
                            <th className="px-4 py-3 rounded-l-xl">Category Name</th>
                            <th className="px-4 py-3">Description</th>
                            <th className="px-4 py-3">Products</th>
                            <th className="px-4 py-3 rounded-r-xl text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {categories.map((cat) => {
                            const count = products.filter(
                              (p) => Number(p.category_id) === Number(cat.category_id)
                            ).length;
                            return (
                              <tr key={cat.category_id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3.5 font-semibold text-slate-900">
                                  {cat.category_name}
                                </td>
                                <td className="px-4 py-3.5 text-slate-600 text-xs">
                                  {cat.description || '—'}
                                </td>
                                <td className="px-4 py-3.5">
                                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                                    {count}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCategory(cat.category_id)}
                                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                                  >
                                    Delete
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== TAB 4: ORDERS MANAGEMENT ==================== */}
              {activeTab === 'orders' && (
                <div className="bg-white rounded-2xl p-6 border border-slate-200/70 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-bold text-slate-900">
                      All Customer Orders ({filteredOrders.length})
                    </h2>
                    <div className="flex flex-wrap gap-1.5">
                      {['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'].map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setOrderFilter(st)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                              orderFilter === st
                                ? 'bg-[#1B4D3E] text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {st}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="bg-[#F6F7F9] text-slate-500 text-xs font-medium">
                          <th className="px-4 py-3 rounded-l-xl">Order</th>
                          <th className="px-4 py-3">Customer Info</th>
                          <th className="px-4 py-3">Shipping Address</th>
                          <th className="px-4 py-3">Payment</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 rounded-r-xl text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredOrders.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="px-4 py-8 text-center text-slate-400 text-xs">
                              No orders match the current filter.
                            </td>
                          </tr>
                        ) : (
                          filteredOrders.map((order) => {
                            const orderKey = order.order_id || order.id;
                            const isPaid =
                              order.payment_status === 'paid' ||
                              order.payment_method === 'bank_transfer';
                            return (
                              <tr key={orderKey} className="hover:bg-slate-50/70 align-top">
                                <td className="px-4 py-3.5">
                                  <p className="font-semibold text-slate-900">
                                    {order.order_code || `#${orderKey}`}
                                  </p>
                                  <p className="text-[11px] text-slate-400">
                                    {order.created_at
                                      ? new Date(order.created_at).toLocaleDateString('en-CA')
                                      : '—'}
                                  </p>
                                </td>
                                <td className="px-4 py-3.5">
                                  <p className="font-medium text-slate-800">
                                    {order.shipping_name || order.full_name || 'Customer'}
                                  </p>
                                  {order.email && (
                                    <p className="text-xs text-slate-500">{order.email}</p>
                                  )}
                                  {order.shipping_phone && (
                                    <p className="text-xs text-slate-400">{order.shipping_phone}</p>
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs">
                                  <p>{order.shipping_address || '—'}</p>
                                  {order.items_summary && (
                                    <p className="text-[11px] text-slate-400 mt-1">
                                      Items: {order.items_summary}
                                    </p>
                                  )}
                                </td>
                                <td className="px-4 py-3.5">
                                  <p className="text-xs font-medium text-slate-700 capitalize">
                                    {(order.payment_method || 'cod').replace('_', ' ')}
                                  </p>
                                  <span
                                    className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                      isPaid
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : 'bg-amber-100 text-amber-700'
                                    }`}
                                  >
                                    {order.payment_status || (isPaid ? 'paid' : 'pending')}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5">
                                  <select
                                    value={order.order_status}
                                    onChange={(e) =>
                                      handleOrderStatusChange(orderKey, e.target.value)
                                    }
                                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border-0 cursor-pointer outline-none ${
                                      STATUS_BADGE[order.order_status] || 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    <option value="pending">Pending</option>
                                    <option value="processing">Processing</option>
                                    <option value="shipped">Shipped</option>
                                    <option value="delivered">Delivered</option>
                                    <option value="cancelled">Cancelled</option>
                                  </select>
                                </td>
                                <td className="px-4 py-3.5 text-right font-bold text-slate-900 whitespace-nowrap">
                                  ${Number(order.total_amount || 0).toFixed(2)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ==================== TAB 5: CUSTOMER REVIEWS ==================== */}
              {activeTab === 'reviews' && (
                <div className="bg-white rounded-2xl p-6 border border-slate-200/70 shadow-2xs">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Customer Reviews ({filteredReviews.length})
                    </h2>
                    <Link
                      to="/reviews"
                      className="text-xs font-semibold text-[#1B4D3E] hover:underline"
                    >
                      Public Reviews Page ↗
                    </Link>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="bg-[#F6F7F9] text-slate-500 text-xs font-medium">
                          <th className="px-4 py-3 rounded-l-xl">Product</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Rating</th>
                          <th className="px-4 py-3">Comment</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3 rounded-r-xl text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredReviews.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="px-4 py-8 text-center text-slate-400 text-xs">
                              No customer reviews found.
                            </td>
                          </tr>
                        ) : (
                          filteredReviews.map((rev) => (
                            <tr key={rev.review_id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3.5 font-semibold text-slate-900">
                                <Link
                                  to={`/product/${rev.product_id}`}
                                  className="hover:text-[#1B4D3E] hover:underline"
                                >
                                  {rev.product_name || `Product #${rev.product_id}`}
                                </Link>
                              </td>
                              <td className="px-4 py-3.5">
                                <p className="font-medium text-slate-800">
                                  {rev.full_name || 'Customer'}
                                </p>
                                {rev.email && (
                                  <p className="text-xs text-slate-400">{rev.email}</p>
                                )}
                              </td>
                              <td className="px-4 py-3.5 text-amber-500 font-semibold whitespace-nowrap">
                                {'★'.repeat(Number(rev.rating))}
                                <span className="text-slate-300">
                                  {'★'.repeat(5 - Number(rev.rating))}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-slate-600 max-w-xs">
                                {rev.comment || '(No comment)'}
                              </td>
                              <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                                {rev.created_at
                                  ? new Date(rev.created_at).toLocaleDateString('en-CA')
                                  : '—'}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReview(rev.review_id)}
                                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}