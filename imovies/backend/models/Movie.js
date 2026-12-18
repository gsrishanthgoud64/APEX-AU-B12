const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Movie title is required'],
      trim: true,
    },
    tmdbId: {
      type: Number,
      index: true,
      sparse: true,
    },
    description: {
      type: String,
      default: '',
    },
    posterUrl: {
      type: String,
      default: '',
    },
    backdropUrl: {
      type: String,
      default: '',
    },
    screenPosterUrl: {
      type: String,
      default: '',
    },
    trailerUrl: {
      type: String,
      default: '',
    },
    featuredVideoUrl: {
      type: String,
      default: '',
    },
    heroDisplayMode: {
      type: String,
      enum: ['poster', 'video'],
      default: 'poster',
    },
    videoMetadata: {
      filename: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      sizeBytes: { type: Number, default: 0 },
      durationSeconds: { type: Number, default: 0 },
      resolution: { type: String, default: '' },
      storageProvider: { type: String, default: 'local' },
    },
    language: {
      type: String,
      default: 'Telugu',
    },
    languageCode: {
      type: String,
      default: 'te-IN',
    },
    genres: [{ type: String }],
    durationMinutes: {
      type: Number,
      default: 150,
    },
    releaseDate: {
      type: Date,
    },
    rating: {
      type: Number,
      min: 0,
      max: 10,
      default: 0,
    },
    certificate: {
      type: String,
      default: 'UA',
    },
    cast: [
      {
        name: String,
        character: String,
        profileUrl: String,
      },
    ],
    crew: [
      {
        name: String,
        job: String,
      },
    ],
    status: {
      type: String,
      enum: ['now_showing', 'upcoming', 'trending', 'archived'],
      default: 'now_showing',
    },
    isFeaturedHomepage: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Movie', movieSchema);
