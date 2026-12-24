// Small original icons, drawn as chunky stickers.
const K = '#1a1038', s = (vb, body) => `<svg viewBox="0 0 ${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
const L = `stroke="${K}" stroke-linejoin="round" stroke-linecap="round"`;
export const ICON = {
  star: s('32 32', `<path d="M16 2.5l4 8.6 9.4 1.1-7 6.4 1.9 9.3L16 23.2l-8.3 4.7 1.9-9.3-7-6.4 9.4-1.1z" fill="#ffd23f" ${L} stroke-width="3"/>`),
  tick: s('24 24', '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'),
  // one greedy hand shooting out for a curry puff
  grab: s('96 88', `<path d="M31 27c0-9 8-15 17-15s17 6 17 15c0 6-7 8-17 8s-17-2-17-8z" fill="#ffc45a" ${L} stroke-width="4.5"/><path d="M36 30c3 2 5 2 8 0s5-2 8 0 5 2 8 0" fill="none" stroke="#c9782a" stroke-width="3.5" stroke-linecap="round"/>
<path d="M22 84V62c-6-5-9-14-8-23 .5-5 8-5 9 0l3 11 1-20c.4-6 9-6 9.3 0l.7 17 3-19c1-6 9.5-5 9.2 1l-.7 19 5-14c2-5 10-3 9 3l-3 20 6-7c4-4 10 0 7 5-5 9-8 16-14 22v7z" fill="#ffd9b0" ${L} stroke-width="4.5"/><path d="M19 73h38v15H19z" fill="#fff" ${L} stroke-width="4.5"/>
<path d="M75 18l9-7M79 31l11-1M69 9l3-8" ${L} stroke="#fff" stroke-width="5"/>`),
  // two palms pressed together: you take, you take
  polite: s('96 88', `<path d="M47 84C30 82 24 72 25 58l3-24c1-5 7-5 7 0l1 14 8-34c1-5 8-4 7 1z" fill="#ffd9b0" ${L} stroke-width="4.5"/><path d="M49 84c17-2 23-12 22-26l-3-24c-1-5-7-5-7 0l-1 14-8-34c-1-5-8-4-7 1z" fill="#ffe7cb" ${L} stroke-width="4.5"/><path d="M27 72h42v16H27z" fill="#fff" ${L} stroke-width="4.5"/>
<path d="M80 22c4-7 13-1 7 6l-7 7-7-7c-6-7 3-13 7-6z" fill="#ff6b8f" ${L} stroke-width="3.5"/><path d="M13 14c3-5 9-1 5 4l-5 5-5-5c-4-5 2-9 5-4z" fill="#ff6b8f" ${L} stroke-width="3"/>`),
  plant: s('66 84', `<path d="M33 52C30 34 14 34 8 22c14-3 22 6 24 14C30 20 26 12 33 2c8 10 5 20 3 33 3-9 11-17 23-14-5 13-21 14-24 31z" fill="#38d66f" ${L} stroke-width="4.5"/><path d="M14 50h38l-5 30H19z" fill="#ff7a4d" ${L} stroke-width="4.5"/><path d="M11 47h44v10H11z" fill="#ff9a6b" ${L} stroke-width="4.5"/>`),
  up: s('48 48', `<path d="M24 5l17 18H31v19H17V23H7z" fill="#fff" ${L} stroke-width="4.5"/>`),
  left: s('96 88', `<path d="M45 8 9 44l36 36V60h42V28H45z" fill="#fff" ${L} stroke-width="7"/>`),
  say: s('48 44', `<path d="M7 5h34a4 4 0 0 1 4 4v19a4 4 0 0 1-4 4H24L12 41v-9H7a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z" fill="#fff" ${L} stroke-width="4"/><path d="M15 19l6 6 12-12" fill="none" stroke="#1fb386" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`),
  vote: s('48 44', `<path d="M14 21V4h20v17" fill="#fff" ${L} stroke-width="4"/><path d="M20 9l8 8M28 9l-8 8" stroke="#f04a34" stroke-width="4.5" stroke-linecap="round"/><path d="M4 21h40v19H4z" fill="#ffd23f" ${L} stroke-width="4"/><path d="M13 21h22" ${L} stroke-width="6"/>`),
  eye: s('48 40', `<path d="M3 20C10 8 17 4 24 4s14 4 21 16C38 32 31 36 24 36S10 32 3 20z" fill="#fff" ${L} stroke-width="4"/><circle cx="24" cy="20" r="8" fill="#1a1038"/><circle cx="27" cy="17" r="2.6" fill="#fff"/>`),
  puff: s('56 48', `<path d="M14 40c-9 0-12-9-6-14-3-9 7-15 13-10 4-10 19-9 20 1 10-1 13 12 5 16 1 6-6 9-10 6-5 5-18 5-22 1z" fill="#b6e05a" ${L} stroke-width="4"/><path d="M18 28c4-3 7 3 11 0M32 24c3-2 5 2 8 0" fill="none" stroke="#6f9a22" stroke-width="3.5" stroke-linecap="round"/>`),
  finger: s('56 64', `<path d="M22 60c-7-4-13-13-17-21-3-6 4-10 8-5l5 7V11c0-7 10-7 10 0v17c2-4 9-3 9 1 3-3 8-1 8 3 4-2 7 1 6 6l-2 11c-1 5-3 8-6 11z" fill="#fff" ${L} stroke-width="4.5"/>`),
  phone: s('56 48', `<rect x="18" y="4" width="21" height="40" rx="6" transform="rotate(14 28 24)" fill="#fff" ${L} stroke-width="4"/><path d="M8 12C4 19 4 28 7 35M48 13c4 7 4 16 1 23" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  flag: s('28 30', `<path d="M6 3v25" ${L} stroke-width="5"/><path d="M7 4c7-3 10 3 18 0v13c-8 3-11-3-18 0z" fill="#ff6b57" ${L} stroke-width="3"/>`),
};
