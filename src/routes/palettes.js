const express = require('express');
const mongoose = require('mongoose');
const Palette = require('../models/Palette');
const requireAuth = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

function validatePalette(body) {
  if (!body.name || !body.name.trim()) return '請輸入配色名稱';
  if (!Array.isArray(body.colors) || body.colors.length < 2 || body.colors.length > 6) {
    return 'colors 必須是 2 到 6 個顏色';
  }
  for (const color of body.colors) {
    if (!HEX_RE.test(color.hex || '')) return '每個顏色都要是 #RRGGBB 格式';
    if (typeof color.ratio !== 'number' || color.ratio < 0 || color.ratio > 100) {
      return 'ratio 必須是 0 到 100 的數字';
    }
  }
  return null;
}

function cleanColors(colors) {
  return colors.map((c) => ({ hex: c.hex.toUpperCase(), ratio: c.ratio }));
}

router.get('/', async (req, res, next) => {
  try {
    const palettes = await Palette.find({ userId: req.userId }).sort({ updatedAt: -1 });
    res.json(palettes);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: '找不到這組配色' });
    }
    const palette = await Palette.findOne({ _id: req.params.id, userId: req.userId });
    if (!palette) return res.status(404).json({ error: '找不到這組配色' });
    res.json(palette);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const error = validatePalette(req.body || {});
    if (error) return res.status(400).json({ error });

    const palette = await Palette.create({
      userId: req.userId,
      name: req.body.name.trim(),
      colors: cleanColors(req.body.colors),
    });
    res.status(201).json(palette);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const error = validatePalette(req.body || {});
    if (error) return res.status(400).json({ error });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: '找不到這組配色' });
    }

    const palette = await Palette.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { name: req.body.name.trim(), colors: cleanColors(req.body.colors) },
      { new: true }
    );
    if (!palette) return res.status(404).json({ error: '找不到這組配色' });
    res.json(palette);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: '找不到這組配色' });
    }
    const deleted = await Palette.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ error: '找不到這組配色' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;