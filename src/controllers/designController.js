const mongoose = require('mongoose');
const Design = require('../models/Design');
const Palette = require('../models/Palette');

const MAX_TITLE = 80;
const MAX_HTML = 1000000;

const notFound = (res) => res.status(404).json({ error: 'Design not found' });

function validateTitle(title) {
  if (typeof title !== 'string' || !title.trim()) return ['title is required'];
  if (title.trim().length > MAX_TITLE) return [`title must be at most ${MAX_TITLE} characters`];
  return [];
}

function validateHtml(html) {
  if (typeof html !== 'string' || !html.trim()) return ['html is required'];
  if (html.length > MAX_HTML) return [`html must be at most ${MAX_HTML} characters`];
  return [];
}

async function checkPalette(paletteId, userId) {
  if (paletteId === null) return [];
  if (typeof paletteId !== 'string' || !mongoose.isValidObjectId(paletteId)) {
    return ['paletteId must be a valid id or null'];
  }
  const owned = await Palette.exists({ _id: paletteId, userId });
  return owned ? [] : ['paletteId does not match one of your palettes'];
}

exports.list = async (req, res) => {
  const filter = { userId: req.userId };
  if (req.query.paletteId !== undefined) {
    const value = req.query.paletteId;
    if (typeof value !== 'string' || !mongoose.isValidObjectId(value)) {
      return res.status(400).json({ error: 'paletteId must be a valid id' });
    }
    filter.paletteId = value;
  }
  const designs = await Design.find(filter).select('-html').sort({ updatedAt: -1 });
  res.json(designs);
};

exports.get = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
  const design = await Design.findOne({ _id: req.params.id, userId: req.userId });
  if (!design) return notFound(res);
  res.json(design);
};

exports.create = async (req, res) => {
  const body = req.body || {};
  const errors = [...validateTitle(body.title), ...validateHtml(body.html)];
  const paletteId = body.paletteId === undefined ? null : body.paletteId;
  if (!errors.length) errors.push(...(await checkPalette(paletteId, req.userId)));
  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });

  const design = await Design.create({
    userId: req.userId,
    paletteId,
    title: body.title.trim(),
    html: body.html,
  });
  res.status(201).json(design);
};

exports.update = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
  const design = await Design.findOne({ _id: req.params.id, userId: req.userId });
  if (!design) return notFound(res);

  const body = req.body || {};
  if (body.title === undefined && body.html === undefined && body.paletteId === undefined) {
    return res.status(400).json({ error: 'Send at least one of: title, html, paletteId' });
  }

  const errors = [];
  if (body.title !== undefined) errors.push(...validateTitle(body.title));
  if (body.html !== undefined) errors.push(...validateHtml(body.html));
  if (!errors.length && body.paletteId !== undefined) {
    errors.push(...(await checkPalette(body.paletteId, req.userId)));
  }
  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });

  if (body.title !== undefined) design.title = body.title.trim();
  if (body.html !== undefined) design.html = body.html;
  if (body.paletteId !== undefined) design.paletteId = body.paletteId;
  await design.save();
  res.json(design);
};

exports.remove = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
  const deleted = await Design.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!deleted) return notFound(res);
  res.status(204).end();
};
