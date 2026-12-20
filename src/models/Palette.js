const mongoose = require('mongoose');

const paletteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    colors: [
      {
        hex: { type: String, required: true, match: /^#[0-9A-F]{6}$/ },
        ratio: { type: Number, required: true, min: 0, max: 100 },
        _id: false,
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Palette', paletteSchema);