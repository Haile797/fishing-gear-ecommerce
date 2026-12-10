import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    axiosClient.get('/orders/my-orders').then((res) => setOrders(res.data));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Order History and Tracking</h1>

      <div className="space-y-4">
        {orders.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500">
            No purchase records found.
          </div>
        ) : (
          orders.map((order) => (
            <div key={order.order_id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex flex-wrap justify-between items-center gap-4 border-b pb-4">
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase">Order Reference</span>
                  <h2 className="font-bold text-slate-900">{order.order_code}</h2>
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase">Total Paid</span>
                  <p className="font-bold text-sky-700">${Number(order.total_amount).toFixed(2)}</p>
                </div>
                <div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase bg-sky-100 text-sky-800">
                    {order.order_status}
                  </span>
                </div>
              </div>

              <div className="mt-4 text-sm text-slate-600 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <p><strong>Recipient:</strong> {order.shipping_name} ({order.shipping_phone})</p>
                <p><strong>Payment:</strong> {order.payment_method} ({order.payment_status})</p>
                <p className="sm:col-span-2"><strong>Address:</strong> {order.shipping_address}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}