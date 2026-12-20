const mongoose = require('mongoose');
const Palette = require('../models/Palette');
const Design = require('../models/Design');

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const ROLE_KEYS = ['bg', 'surface', 'border', 'text', 'muted', 'primary', 'accent', 'accentText'];
const MIN_COLORS = 2;
const MAX_COLORS = 6;

const notFound = (res) => res.status(404).json({ error: 'Palette not found' });

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function validateName(name) {
  if (typeof name !== 'string' || !name.trim()) return ['name is required'];
  if (name.trim().length > 60) return ['name must be at most 60 characters'];
  return [];
}

function validateColors(colors) {
  if (!Array.isArray(colors) || colors.length < MIN_COLORS || colors.length > MAX_COLORS) {
    return [`colors must be an array of ${MIN_COLORS} to ${MAX_COLORS} items`];
  }
  const errors = [];
  colors.forEach((c, i) => {
    if (!isPlainObject(c)) return errors.push(`colors[${i}] must be an object`);
    if (typeof c.hex !== 'string' || !HEX_RE.test(c.hex)) errors.push(`colors[${i}].hex must look like #RRGGBB`);
    if (typeof c.ratio !== 'number' || !Number.isFinite(c.ratio) || c.ratio < 0 || c.ratio > 100) {
      errors.push(`colors[${i}].ratio must be a number from 0 to 100`);
    }
    if (c.locked !== undefined && typeof c.locked !== 'boolean') errors.push(`colors[${i}].locked must be a boolean`);
  });
  return errors;
}

function validateRoles(roles, count) {
  if (!isPlainObject(roles)) return ['roles must be an object'];
  const errors = [];
  Object.keys(roles).forEach((key) => {
    if (!ROLE_KEYS.includes(key)) return errors.push(`roles.${key} is not a known role`);
    const v = roles[key];
    if (!Number.isInteger(v) || v < 0 || v >= count) errors.push(`roles.${key} must be an integer from 0 to ${count - 1}`);
  });
  return errors;
}

const normalizeColors = (colors) =>
  colors.map((c) => ({ hex: c.hex.toUpperCase(), ratio: c.ratio, locked: c.locked === true }));

exports.list = async (req, res) => {
  const palettes = await Palette.find({ userId: req.userId }).sort({ updatedAt: -1 });
  res.json(palettes);
};

exports.get = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
  const palette = await Palette.findOne({ _id: req.params.id, userId: req.userId });
  if (!palette) return notFound(res);
  res.json(palette);
};

exports.create = async (req, res) => {
  const body = req.body || {};
  const errors = [...validateName(body.name), ...validateColors(body.colors)];
  if (!errors.length && body.roles !== undefined) errors.push(...validateRoles(body.roles, body.colors.length));
  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });

  const palette = await Palette.create({
    userId: req.userId,
    name: body.name.trim(),
    colors: normalizeColors(body.colors),
    roles: body.roles,
  });
  res.status(201).json(palette);
};

exports.update = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
  const palette = await Palette.findOne({ _id: req.params.id, userId: req.userId });
  if (!palette) return notFound(res);

  const body = req.body || {};
  if (body.name === undefined && body.colors === undefined && body.roles === undefined) {
    return res.status(400).json({ error: 'Send at least one of: name, colors, roles' });
  }

  const errors = [];
  if (body.name !== undefined) errors.push(...validateName(body.name));
  if (body.colors !== undefined) errors.push(...validateColors(body.colors));

  const count = Array.isArray(body.colors) ? body.colors.length : palette.colors.length;
  if (body.roles !== undefined) {
    errors.push(...validateRoles(body.roles, count));
  } else if (body.colors !== undefined && !errors.length) {
    const current = palette.toObject().roles || {};
    if (Object.values(current).some((v) => v >= count)) {
      errors.push('roles point to a color that no longer exists, send roles together with colors');
    }
  }
  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });

  if (body.name !== undefined) palette.name = body.name.trim();
  if (body.colors !== undefined) palette.colors = normalizeColors(body.colors);
  if (body.roles !== undefined) palette.roles = body.roles;
  await palette.save();
  res.json(palette);
};

exports.remove = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
  const deleted = await Palette.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!deleted) return notFound(res);
  await Design.updateMany({ paletteId: deleted._id, userId: req.userId }, { paletteId: null });
  res.status(204).end();
};
