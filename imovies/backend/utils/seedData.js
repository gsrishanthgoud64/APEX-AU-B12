function makePosterSvg(title, subtitle, c1 = '#176BFF', c2 = '#0B1426') {
  const safeTitle = String(title || '').replace(/[<>&"]/g, '');
  const safeSub = String(subtitle || '').replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c2}"/>
        <stop offset="65%" stop-color="#05070D"/>
        <stop offset="100%" stop-color="${c1}"/>
      </linearGradient>
    </defs>
    <rect width="500" height="750" fill="url(#bg)"/>
    <circle cx="400" cy="140" r="160" fill="${c1}" opacity="0.22"/>
    <circle cx="90" cy="600" r="190" fill="${c1}" opacity="0.16"/>
    <rect x="28" y="28" width="444" height="694" rx="22" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2"/>
    <text x="48" y="84" fill="#318BFF" font-family="Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="4">IMOVIES TELUGU</text>
    <text x="48" y="545" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="40" font-weight="800">${safeTitle}</text>
    <text x="48" y="592" fill="#A6B0C3" font-family="Arial, sans-serif" font-size="20" font-weight="600">${safeSub}</text>
    <rect x="48" y="636" width="176" height="40" rx="20" fill="${c1}"/>
    <text x="136" y="662" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="16" font-weight="700">IN CINEMAS NOW</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getDefaultRowsLayout() {
  return [
    { rowLabel: 'A', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
    { rowLabel: 'B', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
    { rowLabel: 'C', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
    { rowLabel: 'D', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
    { rowLabel: 'E', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
    { rowLabel: 'F', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
    { rowLabel: 'G', seatCount: 20, category: 'premium', section: 'lower', aisleAfter: [5, 15] },
    { rowLabel: 'H', seatCount: 20, category: 'premium', section: 'lower', aisleAfter: [5, 15] },
    { rowLabel: 'I', seatCount: 18, category: 'vip', section: 'vip', aisleAfter: [4, 14] },
    { rowLabel: 'J', seatCount: 18, category: 'vip', section: 'vip', aisleAfter: [4, 14] },
    { rowLabel: 'BAL-A', seatCount: 20, category: 'premium', section: 'balcony', aisleAfter: [5, 15] },
    { rowLabel: 'BAL-B', seatCount: 20, category: 'premium', section: 'balcony', aisleAfter: [5, 15] },
    { rowLabel: 'BAL-C', seatCount: 20, category: 'premium', section: 'balcony', aisleAfter: [5, 15] },
  ];
}

const DEFAULT_TELUGU_MOVIES = [
  {
    title: 'Vrushakarma',
    language: 'Telugu',
    languageCode: 'te-IN',
    genres: ['Adventure', 'Supernatural Thriller'],
    durationMinutes: 158,
    releaseDate: '2026-12-04',
    rating: 8.6,
    certificate: 'UA',
    description:
      'Starring Naga Chaitanya and directed by Karthik Varma Dandu, Vrushakarma follows an archaeologist drawn into an ancient mystical conspiracy across dense Telugu heartlands.',
    posterUrl: makePosterSvg('VRUSHAKARMA', 'Naga Chaitanya • Dec 2026', '#176BFF', '#0B1426'),
    backdropUrl: makePosterSvg('VRUSHAKARMA', 'Supernatural Adventure Thriller', '#318BFF', '#05070D'),
    featuredVideoUrl: '/videos/imovies-featured.mp4',
    trailerUrl: '/videos/imovies-featured.mp4',
    cast: [
      { name: 'Naga Chaitanya', character: 'Lead' },
      { name: 'Meenakshi Chaudhary', character: 'Female Lead' },
      { name: 'Jayaram', character: 'Supporting' },
      { name: 'Sparsh Shrivastava', character: 'Antagonist' },
    ],
    crew: [{ name: 'Karthik Varma Dandu', job: 'Director' }],
    status: 'now_showing',
    isFeaturedHomepage: true,
  },
  {
    title: 'Alias Rukmini',
    language: 'Telugu',
    languageCode: 'te-IN',
    genres: ['Action', 'Drama'],
    durationMinutes: 146,
    releaseDate: '2026-12-05',
    rating: 8.1,
    certificate: 'UA',
    description:
      'Starring Nithiin and backed by Nani’s production banner, Alias Rukmini blends sharp wit, high-octane action, and emotional family twists.',
    posterUrl: makePosterSvg('ALIAS RUKMINI', 'Nithiin • In Theatres', '#D97706', '#0B1426'),
    backdropUrl: makePosterSvg('ALIAS RUKMINI', 'Action Drama • Telugu', '#F59E0B', '#05070D'),
    trailerUrl: '/videos/imovies-featured.mp4',
    cast: [{ name: 'Nithiin', character: 'Lead' }],
    crew: [{ name: 'Nani', job: 'Producer' }],
    status: 'now_showing',
    isFeaturedHomepage: false,
  },
  {
    title: 'Idupu Kayitham',
    language: 'Telugu',
    languageCode: 'te-IN',
    genres: ['Comedy', 'Social Drama'],
    durationMinutes: 138,
    releaseDate: '2026-12-11',
    rating: 8.3,
    certificate: 'U',
    description:
      'Priyadarshi headlines this sharp, heartfelt Telugu comedy drama exploring everyday life and unexpected courtroom turns.',
    posterUrl: makePosterSvg('IDUPU KAYITHAM', 'Priyadarshi • Dec 2026', '#22C55E', '#0B1426'),
    backdropUrl: makePosterSvg('IDUPU KAYITHAM', 'Family Comedy Drama', '#16A34A', '#05070D'),
    trailerUrl: '/videos/imovies-featured.mp4',
    cast: [{ name: 'Priyadarshi', character: 'Lead' }],
    crew: [],
    status: 'now_showing',
    isFeaturedHomepage: false,
  },
  {
    title: 'Aakasamlo Oka Tara',
    language: 'Telugu',
    languageCode: 'te-IN',
    genres: ['Drama', 'Musical'],
    durationMinutes: 149,
    releaseDate: '2026-11-20',
    rating: 8.4,
    certificate: 'U',
    description:
      'Directed by Pavan Sadineni and starring Dulquer Salmaan, Satvika Veeravalli, and Shruti Haasan, an inspiring aspirational drama running strong in Telugu theatres.',
    posterUrl: makePosterSvg('AAKASAMLO OKA TARA', 'Dulquer Salmaan • Running', '#7C3AED', '#0B1426'),
    backdropUrl: makePosterSvg('AAKASAMLO OKA TARA', 'Aspirational Drama', '#8B5CF6', '#05070D'),
    trailerUrl: '/videos/imovies-featured.mp4',
    cast: [
      { name: 'Dulquer Salmaan', character: 'Lead' },
      { name: 'Satvika Veeravalli', character: 'Tara' },
      { name: 'Shruti Haasan', character: 'Special Role' },
    ],
    crew: [{ name: 'Pavan Sadineni', job: 'Director' }],
    status: 'trending',
    isFeaturedHomepage: false,
  },
  {
    title: 'Alcohol',
    language: 'Telugu',
    languageCode: 'te-IN',
    genres: ['Drama', 'Thriller'],
    durationMinutes: 142,
    releaseDate: '2026-12-19',
    rating: 8.0,
    certificate: 'UA',
    description:
      'Starring Allari Naresh under Sithara Entertainments, a gripping psychological drama arriving this festive season.',
    posterUrl: makePosterSvg('ALCOHOL', 'Allari Naresh • Upcoming', '#EF4444', '#0B1426'),
    backdropUrl: makePosterSvg('ALCOHOL', 'Telugu Drama Thriller', '#DC2626', '#05070D'),
    cast: [{ name: 'Allari Naresh', character: 'Lead' }],
    crew: [],
    status: 'upcoming',
    isFeaturedHomepage: false,
  },
  {
    title: 'Dada',
    language: 'Telugu',
    languageCode: 'te-IN',
    genres: ['Action', 'Mass Entertainer'],
    durationMinutes: 162,
    releaseDate: '2026-12-25',
    rating: 8.8,
    certificate: 'UA',
    description:
      'Nandamuri Balakrishna stars in a high-voltage mass action entertainer slated for Christmas 2026.',
    posterUrl: makePosterSvg('DADA', 'Nandamuri Balakrishna • Dec 25', '#EA580C', '#0B1426'),
    backdropUrl: makePosterSvg('DADA', 'Christmas 2026 Release', '#F97316', '#05070D'),
    cast: [{ name: 'Nandamuri Balakrishna', character: 'Dada' }],
    crew: [],
    status: 'upcoming',
    isFeaturedHomepage: false,
  },
  {
    title: 'King 100',
    language: 'Telugu',
    languageCode: 'te-IN',
    genres: ['Action', 'Drama'],
    durationMinutes: 155,
    releaseDate: '2026-12-25',
    rating: 8.7,
    certificate: 'UA',
    description:
      'Akkineni Nagarjuna’s milestone 100th film arrives in grand style for the Christmas holiday window.',
    posterUrl: makePosterSvg('KING 100', 'Nagarjuna • Milestone 100th', '#0EA5E9', '#0B1426'),
    backdropUrl: makePosterSvg('KING 100', 'Action Drama • Dec 25', '#38BDF8', '#05070D'),
    cast: [{ name: 'Akkineni Nagarjuna', character: 'Lead' }],
    crew: [],
    status: 'upcoming',
    isFeaturedHomepage: false,
  },
];

const DEFAULT_THEATRES = [
  {
    name: 'IMOVIES AMB Cinemas',
    address: 'Gachibowli - Miyapur Rd, Kondapur',
    city: 'Hyderabad',
    state: 'Telangana',
    lat: 17.4589,
    lng: 78.3635,
    rating: 4.8,
    amenities: ['Dolby Atmos', 'Balcony Premium', '4K Laser', 'Recliners'],
  },
  {
    name: 'IMOVIES Prasad Multiplex',
    address: 'NTR Gardens, Necklace Road',
    city: 'Hyderabad',
    state: 'Telangana',
    lat: 17.4126,
    lng: 78.4659,
    rating: 4.7,
    amenities: ['Large Screen', 'Balcony Premium', 'Dolby 7.1'],
  },
  {
    name: 'IMOVIES PVP Square Mall',
    address: 'MG Road, Labbipet',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    lat: 16.5015,
    lng: 80.6416,
    rating: 4.6,
    amenities: ['Dolby Atmos', 'Balcony Premium', '3D Laser'],
  },
];

module.exports = {
  makePosterSvg,
  getDefaultRowsLayout,
  DEFAULT_TELUGU_MOVIES,
  DEFAULT_THEATRES,
};
