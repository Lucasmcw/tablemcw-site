/* =====================================================================
   TableMCW site settings — the only file you normally need to edit.
   Read README.md ("Handbook") before changing anything here.
   ===================================================================== */
window.TABLEMCW = {

  // Link to your Games Sheet, published as CSV.
  // Google Sheets → File → Share → Publish to web → "Games" tab →
  // "Comma-separated values (.csv)" → Publish → copy the link and paste it
  // between the quotes. Leave it empty to use data/games.csv instead.
  SHEET_CSV_URL: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTzazWVqOpMNC9xVwB4FU1M-1vtgne_qVm8CwYKk0b1k99dcKB2I_rWR0D9UTPrfVUMTqq_T5GYHArc/pub?output=csv',

  // Every form posts to the site's own form handler (src/worker.js), which saves
  // answers in Cloudflare (D1 → tablemcw-forms). Leave this empty to use it.
  FORM_ENDPOINT: '',

  // Cloudflare Turnstile spam check (invisible). Public key; the secret lives in Cloudflare.
  TURNSTILE_SITE_KEY: '0x4AAAAAAGtQQ1Np2BxASCdb',

  CONTACT_EMAIL: 'contact@tablelm.com',

  // Status text that only repeats the board column a game sits in.
  // A status in this list is not shown on the home cards.
  HIDE_STATUS: ['In the workshop', 'In playtesting', 'Pitching to publishers'],

  // The columns on the game board, left to right, and their colors.
  // A game's "stage" in the Sheet must match one of these names.
  STAGES: [
    { name: 'Prototype',   color: '#5E6660' },
    { name: 'Playtesting', color: '#2E7466' },
    { name: 'Pitching',    color: '#A35F14' },
    { name: 'Published',   color: '#1E3A2F' }
  ]
};
