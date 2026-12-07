import { Router } from 'express';
import mongoose from 'mongoose';
import { optionalAuth, protect, allow, ROLE } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { q } from '../middleware/security.js';
import { logActivity } from './activity.js';
import { escapeRegex } from './slugify.js';

const SYSTEM_FIELDS = ['_id', 'id', 'createdAt', 'updatedAt', '__v'];

/**
 * Builds a REST router for a model:
 *   GET    /        list  (public sees active items; logged-in staff can pass ?all=1)
 *   GET    /:key    one   (by id or slug)
 *   POST   /        create
 *   PUT    /:id     update
 *   DELETE /:id     delete
 */
export function crudRouter(Model, opts = {}) {
  const {
    entity = Model.modelName,
    searchFields = ['name'],
    filters = [],
    filterValue = {}, // optional: field -> (value) => Mongo condition
    populate = '',
    sort = 'order -createdAt',
    publicRead = true,
    readRoles = ROLE.ALL,
    writeRoles = ROLE.CONTENT,
    deleteRoles = ROLE.ADMIN,
    activeField = 'active',
    protectedFields = [],
    select = '',
    label = (d) => d.name || d.title || d.question || d._id,
    extend,
  } = opts;

  const router = Router();
  const strip = (body) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Send the record as a JSON object.');
    const out = { ...body };
    for (const f of [...SYSTEM_FIELDS, ...protectedFields]) delete out[f];
    return out;
  };
  const canRead = (req) => publicRead || (req.user && readRoles.includes(req.user.role));
  const denied = (req) =>
    req.user
      ? new HttpError(403, `Your role (${req.user.role}) cannot view this. Ask an admin for access.`)
      : new HttpError(401, 'Please log in to continue.');
  const isStaff = (req) => Boolean(req.user);

  if (extend) extend(router);

  router.get('/', optionalAuth, async (req, res) => {
    if (!canRead(req)) throw denied(req);
    const filter = {};
    if (activeField && Model.schema.path(activeField) && !(isStaff(req) && q(req, 'all') === '1')) filter[activeField] = true;
    for (const f of filters) {
      const v = q(req, f);
      if (!v) continue;
      if (v === 'true' || v === 'false') filter[f] = v === 'true';
      else if (Model.schema.path(f)?.instance === 'ObjectId' && !mongoose.isValidObjectId(v)) continue;
      else filter[f] = filterValue[f] ? filterValue[f](v) : v;
    }
    const search = q(req, 'q');
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = searchFields.map((f) => ({ [f]: rx }));
    }
    const page = Math.max(1, parseInt(q(req, 'page'), 10) || 1);
    const limit = Math.min(500, Math.max(1, parseInt(q(req, 'limit'), 10) || 100));
    const sortParam = q(req, 'sort');
    const sortBy = /^[-\w ]{1,60}$/.test(sortParam) && !/password|token|lock|failed/i.test(sortParam) ? sortParam : sort;

    const [items, total] = await Promise.all([
      Model.find(filter).select(select).sort(sortBy).skip((page - 1) * limit).limit(limit).populate(populate).lean(),
      Model.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
  });

  router.get('/:key', optionalAuth, async (req, res) => {
    if (!canRead(req)) throw denied(req);
    const { key } = req.params;
    const where = mongoose.isValidObjectId(key) ? { _id: key } : { slug: key };
    if (activeField && Model.schema.path(activeField) && !isStaff(req)) where[activeField] = true;
    const doc = await Model.findOne(where).select(select).populate(populate).lean();
    if (!doc) throw new HttpError(404, `${entity} not found.`);
    res.json(doc);
  });

  router.post('/', protect, allow(...writeRoles), async (req, res) => {
    const doc = await Model.create(strip(req.body));
    logActivity(req, 'create', entity, doc._id, `Created ${entity}: ${label(doc)}`);
    res.status(201).json(doc);
  });

  router.put('/:id', protect, allow(...writeRoles), async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id.');
    const doc = await Model.findById(req.params.id);
    if (!doc) throw new HttpError(404, `${entity} not found.`);
    doc.set(strip(req.body));
    await doc.save();
    logActivity(req, 'update', entity, doc._id, `Updated ${entity}: ${label(doc)}`);
    res.json(doc);
  });

  router.delete('/:id', protect, allow(...deleteRoles), async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id.');
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) throw new HttpError(404, `${entity} not found.`);
    logActivity(req, 'delete', entity, doc._id, `Deleted ${entity}: ${label(doc)}`);
    res.json({ ok: true });
  });

  return router;
}
