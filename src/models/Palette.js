const mongoose = require('mongoose');

const colorSchema = new mongoose.Schema(
  {
    hex: { type: String, required: true, match: /^#[0-9A-F]{6}$/ },
    ratio: { type: Number, required: true, min: 0, max: 100 },
    locked: { type: Boolean, default: false },
  },
  { _id: false }
);

const role = { type: Number, min: 0, max: 5, validate: Number.isInteger };

const paletteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    colors: {
      type: [colorSchema],
      validate: (v) => v.length >= 2 && v.length <= 6,
    },
    roles: {
      bg: role,
      surface: role,
      border: role,
      text: role,
      muted: role,
      primary: role,
      accent: role,
      accentText: role,
    },
  },
  { timestamps: true }
);

paletteSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Palette', paletteSchema);
