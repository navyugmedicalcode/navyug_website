import { Link } from 'react-router-dom';
import Seo from '../components/ui/Seo.jsx';
import { HeroSearch } from '../components/home/Hero.jsx';
import { useSsr } from '../lib/ssr.js';

export default function NotFound() {
  // Server-side rendering answers with HTTP 404, so Google drops dead links instead of indexing them.
  const ssr = useSsr();
  if (ssr) ssr.status = 404;
  return (
    <section className="section">
      <Seo title="Page not found" noindex />
      <div className="container-x max-w-2xl text-center">
        <p className="font-display text-7xl font-bold text-navy-100">404</p>
        <h1 className="h-section mt-2">We couldn’t find that page</h1>
        <p className="lede mx-auto mt-3">The link may be old or mistyped. Search for a doctor or department, or go back to the home page.</p>
        <HeroSearch className="mx-auto mt-8 max-w-xl text-left" />
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/" className="btn-primary">
            Home page
          </Link>
          <Link to="/contact" className="btn-ghost">
            Contact us
          </Link>
        </div>
      </div>
    </section>
  );
}
