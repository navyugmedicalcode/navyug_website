import { Router } from 'express';
import { crudRouter } from '../utils/crud.js';
import { ROLE } from '../middleware/auth.js';
import {
  Department,
  Doctor,
  Treatment,
  Equipment,
  Banner,
  Testimonial,
  BlogPost,
  Announcement,
  GalleryItem,
  Partner,
  Faq,
} from '../models/content.js';
import { Appointment, Enquiry } from '../models/requests.js';

const router = Router();

router.use(
  '/departments',
  crudRouter(Department, { searchFields: ['name', 'shortDescription'], filters: ['featured'], sort: 'order name' })
);
router.use(
  '/doctors',
  crudRouter(Doctor, {
    searchFields: ['name', 'specialisation', 'qualification', 'expertise'],
    filters: ['department', 'featured', 'specialisation'],
    populate: 'department',
    sort: 'order name',
  })
);
router.use(
  '/treatments',
  crudRouter(Treatment, { searchFields: ['name', 'shortDescription', 'symptoms'], filters: ['department'], populate: { path: 'department', select: 'name slug' }, sort: 'name' })
);
router.use(
  '/equipment',
  crudRouter(Equipment, {
    searchFields: ['name', 'purpose'],
    filters: ['department'],
    populate: [{ path: 'department', select: 'name slug' }, { path: 'treatments', select: 'name slug' }],
    sort: 'order name',
  })
);
router.use('/banners', crudRouter(Banner, { searchFields: ['title'], sort: 'order', label: (d) => d.title }));
router.use('/testimonials', crudRouter(Testimonial, { searchFields: ['name', 'message', 'treatment', 'location'], filters: ['source'], filterValue: { source: (v) => (v === 'admin' ? { $ne: 'patient' } : v) }, sort: 'order -createdAt', publicRead: false, readRoles: ROLE.CONTENT }));
router.use(
  '/blog',
  crudRouter(BlogPost, {
    searchFields: ['title', 'excerpt', 'tags'],
    filters: ['category', 'authorDoctor'],
    sort: '-publishedAt',
    deleteRoles: ROLE.CONTENT,
    // What the post page's author box shows; a doctor who is no longer listed is left out.
    populate: {
      path: 'authorDoctor',
      select: 'name slug photo designation qualification specialisation experience about department',
      match: { active: true },
      populate: { path: 'department', select: 'name slug' },
    },
  })
);
router.use('/announcements', crudRouter(Announcement, { searchFields: ['title', 'message'], sort: '-createdAt', deleteRoles: ROLE.CONTENT }));
router.use('/gallery', crudRouter(GalleryItem, { searchFields: ['title', 'category'], filters: ['category', 'type'], sort: 'order -createdAt', deleteRoles: ROLE.CONTENT }));
router.use('/partners', crudRouter(Partner, { filters: ['type'], sort: 'type order name', searchFields: ['name', 'description'] }));
router.use('/faqs', crudRouter(Faq, { searchFields: ['question', 'answer'], filters: ['category'], sort: 'category order' }));

/* Staff-only request inboxes */
router.use(
  '/appointments',
  crudRouter(Appointment, {
    publicRead: false,
    readRoles: ROLE.CONTENT,
    searchFields: ['patientName', 'phone', 'refNo', 'email'],
    filters: ['status', 'doctor', 'department', 'date'],
    populate: [{ path: 'doctor', select: 'name' }, { path: 'department', select: 'name' }],
    sort: '-createdAt',
    activeField: null,
    protectedFields: ['refNo'],
    label: (d) => `${d.refNo} (${d.patientName})`,
  })
);
router.use(
  '/enquiries',
  crudRouter(Enquiry, { publicRead: false, readRoles: ROLE.CONTENT, searchFields: ['name', 'phone', 'email', 'subject'], filters: ['status'], sort: '-createdAt', activeField: null })
);

export default router;
