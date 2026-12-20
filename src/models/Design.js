const mongoose = require('mongoose');

const designSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    paletteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Palette', default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    html: { type: String, required: true, maxlength: 1000000 },
  },
  { timestamps: true }
);

designSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Design', designSchema);
