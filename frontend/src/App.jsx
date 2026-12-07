import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import PublicLayout from './components/layout/PublicLayout.jsx';
import { Loading } from './components/ui/States.jsx';
import Home from './pages/Home.jsx';

const About = lazy(() => import('./pages/About.jsx'));
const Departments = lazy(() => import('./pages/Departments.jsx'));
const DepartmentDetail = lazy(() => import('./pages/DepartmentDetail.jsx'));
const Doctors = lazy(() => import('./pages/Doctors.jsx'));
const DoctorDetail = lazy(() => import('./pages/DoctorDetail.jsx'));
const Treatments = lazy(() => import('./pages/Treatments.jsx'));
const TreatmentDetail = lazy(() => import('./pages/TreatmentDetail.jsx'));
const Equipment = lazy(() => import('./pages/Equipment.jsx'));
const Appointment = lazy(() => import('./pages/Appointment.jsx'));
const Medicines = lazy(() => import('./pages/Medicines.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const Gallery = lazy(() => import('./pages/Gallery.jsx'));
const Blog = lazy(() => import('./pages/Blog.jsx'));
const BlogPost = lazy(() => import('./pages/BlogPost.jsx'));
const Faq = lazy(() => import('./pages/Faq.jsx'));
const Insurance = lazy(() => import('./pages/Insurance.jsx'));
const Feedback = lazy(() => import('./pages/Feedback.jsx'));
const Legal = lazy(() => import('./pages/Legal.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

export default function App() {
  return (
    <Suspense fallback={<Loading className="min-h-screen" />}>
      <Routes>
        <Route path="/admin/*" element={<AdminApp />} />
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="departments" element={<Departments />} />
          <Route path="departments/:slug" element={<DepartmentDetail />} />
          <Route path="doctors" element={<Doctors />} />
          <Route path="doctors/:slug" element={<DoctorDetail />} />
          <Route path="treatments" element={<Treatments />} />
          <Route path="treatments/:slug" element={<TreatmentDetail />} />
          <Route path="equipment" element={<Equipment />} />
          <Route path="appointment" element={<Appointment />} />
          <Route path="medicines" element={<Medicines />} />
          <Route path="contact" element={<Contact />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="blog" element={<Blog />} />
          <Route path="blog/:slug" element={<BlogPost />} />
          <Route path="faq" element={<Faq />} />
          <Route path="insurance" element={<Insurance />} />
          <Route path="feedback" element={<Feedback />} />
          <Route path="privacy-policy" element={<Legal page="privacy" />} />
          <Route path="terms" element={<Legal page="terms" />} />
          <Route path="disclaimer" element={<Legal page="disclaimer" />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
