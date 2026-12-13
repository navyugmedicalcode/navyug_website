import { lazy, Suspense } from 'react';
import { matchRoutes, useRoutes } from 'react-router-dom';
import PublicLayout from './components/layout/PublicLayout.jsx';
import { Loading } from './components/ui/States.jsx';
import Home from './pages/Home.jsx';

/**
 * A page whose code downloads on demand. `preload()` fetches it ahead of time: the browser does this
 * for the current URL before attaching React to the server-rendered HTML (main.jsx), so the page
 * hydrates in one pass instead of waiting for its code while the rest of the app is already live.
 */
function page(load) {
  let Loaded = null;
  const remember = (m) => {
    Loaded = m.default;
    return m;
  };
  const Lazy = lazy(() => load().then(remember));
  function Page(props) {
    const Component = Loaded || Lazy;
    return <Component {...props} />;
  }
  Page.preload = () => load().then(remember);
  return Page;
}

const About = page(() => import('./pages/About.jsx'));
const Departments = page(() => import('./pages/Departments.jsx'));
const DepartmentDetail = page(() => import('./pages/DepartmentDetail.jsx'));
const Doctors = page(() => import('./pages/Doctors.jsx'));
const DoctorDetail = page(() => import('./pages/DoctorDetail.jsx'));
const Treatments = page(() => import('./pages/Treatments.jsx'));
const TreatmentDetail = page(() => import('./pages/TreatmentDetail.jsx'));
const Equipment = page(() => import('./pages/Equipment.jsx'));
const Appointment = page(() => import('./pages/Appointment.jsx'));
const Medicines = page(() => import('./pages/Medicines.jsx'));
const Contact = page(() => import('./pages/Contact.jsx'));
const Gallery = page(() => import('./pages/Gallery.jsx'));
const Blog = page(() => import('./pages/Blog.jsx'));
const BlogPost = page(() => import('./pages/BlogPost.jsx'));
const Faq = page(() => import('./pages/Faq.jsx'));
const Insurance = page(() => import('./pages/Insurance.jsx'));
const Feedback = page(() => import('./pages/Feedback.jsx'));
const Legal = page(() => import('./pages/Legal.jsx'));
const NotFound = page(() => import('./pages/NotFound.jsx'));

const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

const route = (path, Page, props) => ({ ...(path ? { path } : { index: true }), element: <Page {...props} />, preload: Page.preload });

const routes = [
  { path: '/admin/*', element: <AdminApp /> },
  {
    element: <PublicLayout />,
    children: [
      route(null, Home),
      route('about', About),
      route('departments', Departments),
      route('departments/:slug', DepartmentDetail),
      route('doctors', Doctors),
      route('doctors/:slug', DoctorDetail),
      route('treatments', Treatments),
      route('treatments/:slug', TreatmentDetail),
      route('equipment', Equipment),
      route('appointment', Appointment),
      route('medicines', Medicines),
      route('contact', Contact),
      route('gallery', Gallery),
      route('blog', Blog),
      route('blog/:slug', BlogPost),
      route('faq', Faq),
      route('insurance', Insurance),
      route('feedback', Feedback),
      route('privacy-policy', Legal, { page: 'privacy' }),
      route('terms', Legal, { page: 'terms' }),
      route('disclaimer', Legal, { page: 'disclaimer' }),
      route('*', NotFound),
    ],
  },
];

/** Public pages with a fixed address ("/", "/about", …), for the sitemap. */
export const staticPaths = routes[1].children.filter((r) => r.index || !/[:*]/.test(r.path)).map((r) => (r.index ? '/' : `/${r.path}`));

/** Download the code of the page at `pathname`. */
export function preloadPage(pathname) {
  return Promise.all((matchRoutes(routes, pathname) || []).map((m) => m.route.preload?.()));
}

export default function App() {
  return <Suspense fallback={<Loading className="min-h-screen" />}>{useRoutes(routes)}</Suspense>;
}
