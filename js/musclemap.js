// Small front-view muscle map (style "A · Linien"): cream outlines, target muscles filled beige.
const M={
 scm:'M91 60 L99 82 L95 84 L87 63 Z',
 trap:'M89 66 Q78 75 60 81 Q70 87 80 84 Q90 80 96 79 Z',
 delt:'M60 83 Q44 86 42 108 Q43 122 50 128 Q55 108 70 92 Q66 85 60 83 Z',
 pec:'M98 88 L76 88 Q66 92 61 104 Q64 122 82 126 Q95 125 98 119 Z',
 biceps:'M50 131 Q44 150 46 170 Q52 175 57 169 Q61 150 58 130 Q54 128 50 131 Z',
 triceps:'M47 126 Q38 146 41 170 L44 171 Q42 150 48 132 Z',
 forearm:'M44 176 Q35 200 37 234 L46 236 Q55 212 58 176 Q51 172 44 176 Z',
 hand:'M37 238 Q33 256 39 268 Q47 268 48 252 L46 238 Z',
 serratus:'M62 110 Q60 120 64 130 L70 127 Q66 120 67 112 Z M63 132 Q62 140 66 148 L71 144 Q68 138 69 131 Z',
 oblique:'M66 150 Q62 168 68 184 Q74 194 80 198 L83 158 Q78 142 72 134 Q68 142 66 150 Z',
 abs1:'M86 130 Q97 128 98 131 L98 147 L86 148 Q84 138 86 130 Z',
 abs2:'M85 151 L98 150 L98 167 L85 168 Z',
 abs3:'M85 171 L98 170 L98 188 L86 189 Z',
 abs4:'M86 192 L98 191 L98 224 Q91 216 86 206 Z',
 tfl:'M70 198 Q63 212 65 230 L74 234 Q77 214 80 202 Z',
 vlat:'M64 232 Q56 272 63 310 Q69 318 73 312 Q71 272 74 238 Z',
 rfem:'M76 228 Q71 268 75 304 Q81 312 86 303 Q88 266 84 226 Q80 222 76 228 Z',
 vmed:'M87 268 Q84 294 87 314 Q95 314 95 300 Q93 282 87 268 Z',
 sart:'M74 214 Q76 220 78 224 Q88 260 95 296 L97 294 Q91 256 82 220 Q79 214 74 214 Z',
 add:'M86 224 Q92 238 97 252 L98 230 Q93 224 88 220 Z',
 knee:'M75 316 Q82 312 89 316 Q90 326 82 332 Q74 326 75 316 Z',
 tib:'M70 334 Q65 368 69 398 L75 398 Q78 368 78 336 Z',
 calf:'M80 336 Q91 350 89 378 L83 396 Q80 366 80 336 Z',
 foot:'M67 401 Q61 412 64 419 L88 419 Q86 408 82 400 Z'
};
const NECK='M90 58 L110 58 L111 80 L89 80 Z';
const st = 'fill="none" stroke="#F5EFE3" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round"';
const hi = 'fill="#D9C8A9" fill-opacity=".9" stroke="#F5EFE3" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round"';
export function muscleMap(focus = []) {
  const half = Object.entries(M).map(([k, d]) => `<path d="${d}" ${focus.includes(k) ? hi : st}/>`).join('');
  return `<svg viewBox="36 4 128 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="${NECK}" ${st}/><g>${half}</g><g transform="translate(200 0) scale(-1 1)">${half}</g>
    <ellipse cx="100" cy="36" rx="18" ry="23" ${st}/></svg>`;
}
