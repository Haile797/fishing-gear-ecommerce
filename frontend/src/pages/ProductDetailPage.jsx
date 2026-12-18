import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, ShoppingCart, ArrowLeft } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDetail = async () => {
    try {
      setError('');
      const res = await axiosClient.get(`/products/${id}`);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load equipment details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchDetail();
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) {
      alert('Please sign in to add items to the cart.');
      return;
    }
    try {
      await axiosClient.post('/cart/add', { product_id: Number(id), quantity: 1 });
      alert('Added to shopping cart.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add item to cart.');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      alert('Please sign in to submit a product review.');
      return;
    }
    try {
      setSubmitting(true);
      await axiosClient.post('/reviews', {
        product_id: Number(id),
        rating,
        comment: comment.trim()
      });
      setComment('');
      setRating(5);
      await fetchDetail();
      alert('Review submitted successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading equipment details...</div>;
  }

  if (error || !data?.product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <p className="text-red-600 mb-4">{error || 'Product not found.'}</p>
        <Link to="/" className="text-sm text-sky-600 hover:underline">
          ← Back to Catalog
        </Link>
      </div>
    );
  }

  const { product, related_products = [], reviews = [] } = data;
  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, rev) => sum + Number(rev.rating || 0), 0) / reviews.length).toFixed(1)
      : null;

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
          className="w-full h-96 object-contain rounded-xl bg-slate-50 p-4 border border-slate-100"
        />

        <div className="flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-600">
              {product.category_name}
            </span>
            <h1 className="text-3xl font-bold text-slate-900 mt-1">{product.product_name}</h1>

            <div className="flex items-center gap-2 mt-2">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      averageRating && i < Math.round(Number(averageRating))
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-slate-500">
                {averageRating
                  ? `${averageRating} / 5 (${reviews.length} reviews)`
                  : 'No reviews yet'}
              </span>
            </div>

            <p className="text-2xl font-bold text-sky-700 mt-4">${Number(product.price).toFixed(2)}</p>
            <p className="text-sm text-slate-500 mt-1">Available Stock: {product.stock_quantity} units</p>
            <p className="text-slate-700 mt-6 leading-relaxed">{product.description}</p>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={Number(product.stock_quantity) <= 0}
            className="mt-8 w-full bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition"
          >
            <ShoppingCart className="w-5 h-5" />
            <span>
              {Number(product.stock_quantity) > 0 ? 'Add Equipment to Cart' : 'Out of Stock'}
            </span>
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
                <img
                  src={rel.image_url}
                  alt={rel.product_name}
                  className="w-20 h-20 object-contain rounded-lg bg-slate-50 p-1 shrink-0"
                />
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
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900">
              Customer Reviews ({reviews.length})
              {averageRating && (
                <span className="ml-2 text-sm font-semibold text-amber-500">★ {averageRating}</span>
              )}
            </h3>
            <Link to="/reviews" className="text-xs font-medium text-sky-600 hover:underline">
              View All Reviews →
            </Link>
          </div>

          <div className="space-y-4">
            {reviews.length === 0 && (
              <p className="text-sm text-slate-500">No reviews submitted yet. Be the first to review this gear.</p>
            )}
            {reviews.map((rev) => (
              <div key={rev.review_id} className="border-b border-slate-100 pb-3 last:border-b-0">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-sm text-slate-900">
                      {rev.full_name || 'Verified Customer'}
                    </span>
                    {rev.created_at && (
                      <span className="ml-2 text-xs text-slate-400">
                        {new Date(rev.created_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <div className="flex text-amber-400 shrink-0">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < Number(rev.rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-slate-600 mt-1">{rev.comment}</p>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleReviewSubmit} className="bg-white p-6 rounded-xl border border-slate-200 h-fit">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Write a Review</h3>
          <label className="block text-sm font-medium mb-1">Rating (1 to 5 Stars)</label>
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="w-full border border-slate-300 rounded-lg p-2 mb-4 text-sm bg-white"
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

          <button
            type="submit"
            disabled={submitting}
            className="bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition"
          >
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      </div>
    </div>
  );
}