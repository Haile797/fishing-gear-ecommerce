export default function PoliciesPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <h1 className="text-3xl font-bold text-slate-900">Store Policies and Legal Information</h1>

      <section className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
        <h2 className="text-xl font-bold text-sky-700">1. Terms and Conditions</h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          All orders placed on the Fishing Gear Ecommerce Website are subject to product availability and order confirmation. Customers agree to provide accurate shipping and contact information during checkout.
        </p>
      </section>

      <section className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
        <h2 className="text-xl font-bold text-sky-700">2. Privacy Policy</h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          Customer account details, encrypted passwords, order records, and chatbot interactions are stored securely in the relational database solely for order fulfillment and customer support purposes.
        </p>
      </section>

      <section className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
        <h2 className="text-xl font-bold text-sky-700">3. Payment Information</h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          The platform supports Cash on Delivery, Bank Transfer, and Credit Card transactions. Payment statuses are recorded and verified upon order confirmation.
        </p>
      </section>

      <section className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
        <h2 className="text-xl font-bold text-sky-700">4. Return and Refund Policy</h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          Unused fishing rods, reels, lines, and lures in original packaging may be returned within fourteen days of delivery for exchange or full refund.
        </p>
      </section>
    </div>
  );
}