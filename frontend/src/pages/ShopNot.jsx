import { Link } from 'react-router-dom';
export default function ShopNot() {
  return <main className="min-h-screen bg-page px-6 pb-20 pt-40 text-center text-ink">
    <p className="text-accent">404</p>
    <h1 className="my-6 text-4xl font-bold">Page not found</h1>
    <p className="mb-8 text-muted">The page you requested does not exist.</p>
    <Link to="/shop" className="rounded-full bg-accent px-8 py-3 font-semibold text-on-accent">Browse the shop</Link>
  </main>;
}
