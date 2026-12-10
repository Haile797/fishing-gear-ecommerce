import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, CreditCard } from 'lucide-react';
import axiosClient from '../api/axiosClient';

export default function CartPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [shippingName, setShippingName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');

  const loadCart = () => {
    axiosClient.get('/cart').then((res) => setItems(res.data.items || []));
  };

  useEffect(() => {
    loadCart();
  }, []);

  const updateQuantity = async (itemId, quantity) => {
    await axiosClient.put(`/cart/item/${itemId}`, { quantity });
    loadCart();
  };

  const totalAmount = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);

  const handleCheckout = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosClient.post('/orders/checkout', {
        shipping_name: shippingName,
        shipping_phone: shippingPhone,
        shipping_address: shippingAddress,
        payment_method: paymentMethod,
      });
      alert(`Order confirmed. Reference code: ${res.data.order_code}`);
      navigate('/orders');
    } catch (err) {
      alert(err.response?.data?.error || 'Checkout failed.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Shopping Cart and Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500">
              The shopping cart is currently empty.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.cart_item_id}
                className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img src={item.image_url} alt={item.product_name} className="w-20 h-20 object-cover rounded-lg" />
                  <div>
                    <h3 className="font-bold text-slate-900">{item.product_name}</h3>
                    <p className="text-sky-600 font-semibold text-sm">${Number(item.price).toFixed(2)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max={item.stock_quantity}
                    value={item.quantity}
                    onChange={(e) => updateQuantity(item.cart_item_id, Number(e.target.value))}
                    className="w-16 border border-slate-300 rounded-lg px-2 py-1 text-center text-sm"
                  />
                  <button
                    onClick={() => updateQuantity(item.cart_item_id, 0)}
                    className="text-red-500 hover:text-red-700 p-2"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleCheckout} className="bg-white p-6 rounded-xl border border-slate-200 h-fit space-y-4">
          <h2 className="text-lg font-bold border-b pb-3">Delivery and Payment Details</h2>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Recipient Full Name</label>
            <input
              type="text"
              required
              value={shippingName}
              onChange={(e) => setShippingName(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Contact Phone Number</label>
            <input
              type="text"
              required
              value={shippingPhone}
              onChange={(e) => setShippingPhone(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Shipping Address</label>
            <textarea
              rows="2"
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="cod">Cash on Delivery</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="credit_card">Credit Card</option>
            </select>
          </div>

          <div className="pt-4 border-t flex justify-between items-center font-bold text-lg">
            <span>Total Amount</span>
            <span className="text-sky-700">${totalAmount.toFixed(2)}</span>
          </div>

          <button
            type="submit"
            disabled={items.length === 0}
            className="w-full bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition"
          >
            <CreditCard className="w-5 h-5" />
            <span>Place Order</span>
          </button>
        </form>
      </div>
    </div>
  );
}