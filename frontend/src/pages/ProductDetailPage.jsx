import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, ShoppingCart, ArrowLeft } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const fetchDetail = () => {
    axiosClient.get(`/products/${id}`).then((res) => setData(res.data));
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) {
      alert('Please sign in to add items to the cart.');
      return;
    }
    await axiosClient.post('/cart/add', { product_id: Number(id), quantity: 1 });
    alert('Added to shopping cart.');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      alert('Please sign in to submit a product review.');
      return;
    }
    await axiosClient.post('/reviews', { product_id: Number(id), rating, comment });
    setComment('');
    fetchDetail();
  };

  if (!data) return <div className="p-8 text-center text-slate-500">Loading equipment details...</div>;

  const { product, related_products, reviews } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-sky-600 hover:underline mb-6">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Catalog</span>
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 shadow-sm">
        <img
          src={product.image_url}
          alt={product.product_name}
          className="w-full h-96 object-cover rounded-xl bg-slate-100"
        />

        <div className="flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-600">
              {product.category_name}
            </span>
            <h1 className="text-3xl font-bold text-slate-900 mt-1">{product.product_name}</h1>
            <p className="text-2xl font-bold text-sky-700 mt-4">${Number(product.price).toFixed(2)}</p>
            <p className="text-sm text-slate-500 mt-1">Available Stock: {product.stock_quantity} units</p>
            <p className="text-slate-700 mt-6 leading-relaxed">{product.description}</p>
          </div>

          <button
            onClick={handleAddToCart}
            className="mt-8 w-full bg-sky-600 hover:bg-sky-700 text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition"
          >
            <ShoppingCart className="w-5 h-5" />
            <span>Add Equipment to Cart</span>
          </button>
        </div>
      </div>

      {related_products.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Compatible and Recommended Tackle</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {related_products.map((rel) => (
              <Link
                key={rel.product_id}
                to={`/product/${rel.product_id}`}
                className="bg-white p-4 rounded-xl border border-slate-200 hover:border-sky-400 transition flex items-center gap-4"
              >
                <img src={rel.image_url} alt={rel.product_name} className="w-20 h-20 object-cover rounded-lg" />
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">{rel.product_name}</h3>
                  <p className="text-sky-600 font-bold text-sm mt-1">${Number(rel.price).toFixed(2)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <h3 className="text-lg font-bold mb-4">Customer Reviews ({reviews.length})</h3>
          <div className="space-y-4">
            {reviews.length === 0 && <p className="text-sm text-slate-500">No reviews submitted yet.</p>}
            {reviews.map((rev) => (
              <div key={rev.review_id} className="border-b border-slate-100 pb-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{rev.full_name}</span>
                  <div className="flex text-amber-400">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-slate-600 mt-1">{rev.comment}</p>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleReviewSubmit} className="bg-white p-6 rounded-xl border border-slate-200 h-fit">
          <h3 className="text-lg font-bold mb-4">Write a Review</h3>
          <label className="block text-sm font-medium mb-1">Rating (1 to 5 Stars)</label>
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="w-full border border-slate-300 rounded-lg p-2 mb-4 text-sm"
          >
            {[5, 4, 3, 2, 1].map((num) => (
              <option key={num} value={num}>
                {num} Stars
              </option>
            ))}
          </select>

          <label className="block text-sm font-medium mb-1">Evaluation Comment</label>
          <textarea
            rows="3"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
            placeholder="Share field performance and durability feedback..."
            className="w-full border border-slate-300 rounded-lg p-2.5 text-sm mb-4"
          />

          <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium">
            Submit Review
          </button>
        </form>
      </div>
    </div>
  );
}