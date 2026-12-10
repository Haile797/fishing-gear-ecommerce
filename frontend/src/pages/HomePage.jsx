import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Star, ShoppingCart } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('');

  useEffect(() => {
    axiosClient.get('/products/categories').then((res) => setCategories(res.data));
  }, []);

  useEffect(() => {
    const params = {};
    if (selectedCategory) params.category_id = selectedCategory;
    if (search) params.search = search;
    if (sort) params.sort = sort;

    axiosClient.get('/products', { params }).then((res) => setProducts(res.data));
  }, [selectedCategory, search, sort]);

  const handleAddToCart = async (productId) => {
    if (!user) {
      alert('Please sign in to add equipment to the shopping cart.');
      return;
    }
    try {
      await axiosClient.post('/cart/add', { product_id: productId, quantity: 1 });
      alert('Equipment added to shopping cart.');
    } catch {
      alert('Unable to add item to shopping cart.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-gradient-to-r from-slate-900 to-sky-900 rounded-2xl p-8 mb-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold mb-2">Fishing Gear Ecommerce Website</h1>
        <p className="text-sky-200 max-w-2xl text-sm leading-relaxed">
          Explore precision engineered carbon rods, corrosion resistant spinning reels, braided lines, and realistic lures designed for freshwater and saltwater angling.
        </p>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-8 flex flex-col md:flex-row gap-4 justify-between">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search rods, reels, lines, or lures..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-sky-500"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.category_id} value={cat.category_id}>
                {cat.category_name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <div
            key={product.product_id}
            className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
          >
            <Link to={`/product/${product.product_id}`} className="block h-52 overflow-hidden bg-slate-100">
              <img
                src={product.image_url || 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800'}
                alt={product.product_name}
                className="w-full h-full object-cover hover:scale-105 transition duration-300"
              />
            </Link>

            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-600">
                  {product.category_name}
                </span>
                <Link to={`/product/${product.product_id}`}>
                  <h2 className="text-lg font-bold text-slate-900 mt-1 hover:text-sky-600 transition">
                    {product.product_name}
                  </h2>
                </Link>
                <p className="text-slate-600 text-sm mt-2 line-clamp-2">{product.description}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-xl font-bold text-slate-900">${Number(product.price).toFixed(2)}</span>
                  <div className="flex items-center gap-1 text-xs text-amber-500 mt-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>{Number(product.avg_rating).toFixed(1)}</span>
                    <span className="text-slate-400">({product.review_count})</span>
                  </div>
                </div>

                <button
                  onClick={() => handleAddToCart(product.product_id)}
                  className="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}