/* The office: a project's agents drawn as clay robots at work in a room (three.js, loaded only when it is opened).
   Each agent has a desk; what it is doing takes it about the room: reading and searching to the library, the web to
   the shared browser on the wall, a message to the leader's desk, a request to its desk, hand up, turned to you;
   waiting dozes at the desk, then the pantry, then the lounge sofa; a finished session sleeps at its desk.
   The page hands in the project on every poll (update); everything here is drawn from that, nothing is stored. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const CSS = `
.office{display:grid;grid-template-columns:minmax(0,1fr) 300px;height:clamp(480px,calc(100vh - 214px),1400px);border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--surface-2)}
.office .ostage{position:relative;overflow:hidden;min-width:0}
.office .oside{border-left:1px solid var(--line);background:var(--surface);padding:14px;display:flex;flex-direction:column;gap:14px;overflow:auto;min-height:0}
@media (max-width:900px){.office{grid-template-columns:minmax(0,1fr)}.office .oside{display:none}.office .ohud.oside-t{display:none}}
.office.noside{grid-template-columns:minmax(0,1fr)}.office.noside .oside{display:none}
.office .ohud.oside-t button{width:auto;padding:0 9px;display:inline-flex;align-items:center;gap:5px;font:700 12px var(--sans, inherit)}
.office .ohud.opx-t button{width:auto;padding:0 10px;font:700 12px var(--sans, inherit)}
.office .ohud.opx-t button[aria-pressed=true]{background:var(--accent);color:#fff}
.office .osky,.office .odeco{position:relative}
.office .ohud.osky-t button,.office .ohud.odeco-t button{width:auto;padding:0 10px;font:700 12px var(--sans, inherit)}
.office .ohud.osky-t button[aria-pressed=true],.office .ohud.odeco-t button[aria-pressed=true]{background:var(--accent);color:#fff}
.office .oskypop{position:absolute;top:calc(100% + 6px);left:0;z-index:5;width:max-content;max-width:330px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:0 10px 26px var(--shadow, rgba(0,0,0,.14));font:12px var(--sans, inherit);color:var(--text)}
.office .oskypop[hidden]{display:none}
.office .oskypop h5{margin:0 0 6px;font-size:11px;color:var(--faint);letter-spacing:.06em;font-weight:700}
.office .oskypop h5+div{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px}
.office .oskypop h5+div:last-child{margin-bottom:0}
.office .oskypop button{appearance:none;border:1px solid var(--line-strong, var(--line));background:var(--surface);color:var(--text);border-radius:999px;padding:3px 10px;font:600 12px var(--sans, inherit);cursor:pointer}
.office .oskypop button:hover{border-color:var(--accent)}
.office .oskypop button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#fff}
.office .ohud.oside-t svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.8}
.office .oside h4{margin:0 0 8px;font-size:11.5px;color:var(--faint);letter-spacing:.06em;font-weight:700}
.office .ocard{border:1px solid var(--line);border-radius:12px;padding:12px;background:linear-gradient(180deg,var(--surface),var(--surface-2))}
.office .ocard.asking{border:2px solid var(--wait);box-shadow:0 0 0 4px var(--wait-soft, rgba(140,106,16,.12))}
.office .ocard .who{display:flex;gap:10px;align-items:center;min-width:0;cursor:pointer}
.office .ocard .who>div:last-child{min-width:0}
.office .ocard .av{width:58px;height:58px;flex:none}.office .ocard .av svg{width:58px;height:58px}
.office .ocard .nm{font:800 16px var(--mono, ui-monospace,monospace);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.office .ocard .role{font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.office .ocard .badge{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:800;border-radius:999px;padding:1px 9px;margin-top:4px}
.office .b-run{background:var(--run-soft);color:var(--run)}.office .b-wait{background:var(--wait-soft);color:var(--wait)}.office .b-rest{background:var(--done-soft);color:var(--done)}.office .b-ask{background:var(--wait);color:var(--surface)}
.office .ocard dl{display:grid;grid-template-columns:72px minmax(0,1fr);gap:6px 10px;margin:12px 0 0;font-size:12px}
.office .ocard dt{color:var(--faint)}.office .ocard dd{margin:0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.office .ocard dd.m{font-family:var(--mono, ui-monospace,monospace);font-size:11.5px}
.office .ocard .meter{height:6px;background:var(--line);border-radius:3px;overflow:hidden;margin-top:5px}.office .ocard .meter b{display:block;height:100%;background:var(--accent);border-radius:3px}
.office .ocard .acts{display:flex;gap:6px;margin-top:12px}
.office .ocard .acts button,.office .askb .b button{flex:1;appearance:none;border:1px solid var(--line-strong);background:var(--surface);color:var(--text);border-radius:8px;padding:6px 0;font:700 12px var(--sans, inherit);cursor:pointer}
.office .ocard .acts .yes,.office .askb .b .yes{background:var(--accent);border-color:var(--accent);color:#fff}
.office .ocard .acts button:disabled,.office .askb .b button:disabled{opacity:.5;cursor:default}
.office .ofeedbox{flex:1;min-height:0;display:flex;flex-direction:column}
.office .ofeed{display:flex;flex-direction:column;gap:4px;font-size:12px;min-height:0;overflow:hidden}
.office .ofeed div{flex:none;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.office .ofeed div b{color:var(--text)}
.office .ofeed time{font:11px var(--mono, ui-monospace,monospace);color:var(--faint);margin-right:6px}
.office .ofeed .none{color:var(--faint)}
.office .ofeed .in{animation:ofeedin .3s ease-out}
@keyframes ofeedin{from{opacity:0;transform:translateY(-4px)}}
.office .ohud .oname{font:700 12px var(--mono, ui-monospace,monospace);color:var(--muted);padding:0 10px;line-height:22px;white-space:nowrap}
.office .ohud .oname small{font-family:var(--sans, inherit);font-weight:500;color:var(--faint);margin-left:6px}
.office .ohudwrap{position:absolute;top:10px;left:10px;right:10px;z-index:3;display:flex;gap:8px;align-items:center;pointer-events:none}
.office .ohudwrap>*{pointer-events:auto}
.office .oslot{margin-left:auto}
.office canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;touch-action:none}
.office canvas.drag{cursor:grabbing} .office canvas.hot{cursor:pointer}
.office .oov{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}
.office .oov>*{position:absolute;left:0;top:0;pointer-events:auto;will-change:transform;transition:opacity .2s}
.office .oov>.hide{display:none}
.office .ohud{display:flex;gap:2px;padding:2px;border:1px solid var(--line);border-radius:999px;background:color-mix(in srgb,var(--surface) 86%,transparent);backdrop-filter:blur(8px);font:700 12px var(--mono, ui-monospace,monospace);color:var(--muted)}
.office .ohud button{border:none;background:none;color:inherit;width:24px;height:22px;border-radius:999px;font-weight:900;cursor:pointer}
.office .ohud button:hover{background:var(--accent-soft, rgba(58,99,216,.12))}
.office .ohud span{min-width:46px;text-align:center;line-height:22px;cursor:pointer}
.office .ohint{position:absolute;right:10px;bottom:8px;z-index:3;font-size:11px;color:var(--faint);pointer-events:none}
.office .onogl{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:13px;padding:20px;text-align:center}
.office .plate{display:flex;align-items:center;gap:5px;background:color-mix(in srgb,var(--surface) 84%,transparent);backdrop-filter:blur(8px);border:1px solid color-mix(in srgb,var(--line) 70%,transparent);border-radius:999px;padding:1px 9px;font:700 10.5px var(--mono, ui-monospace,monospace);white-space:nowrap;box-shadow:0 4px 14px rgba(59,51,96,.12);cursor:pointer;color:var(--text)}
.office .plate.new{color:var(--accent);border:1.5px dashed var(--accent);background:var(--accent-soft, rgba(58,99,216,.1))}
.office .act{background:color-mix(in srgb,var(--surface) 90%,transparent);backdrop-filter:blur(8px);border:1px solid color-mix(in srgb,var(--line) 70%,transparent);border-radius:12px;padding:3px 9px;font-size:11px;white-space:nowrap;box-shadow:0 4px 14px rgba(59,51,96,.13);max-width:260px;overflow:hidden;text-overflow:ellipsis;cursor:pointer;color:var(--text)}
.office .act b{font-weight:800;margin-right:5px}
.office .act.dim{color:var(--faint)}
.office .askb{z-index:10;background:var(--surface);color:var(--text);border:2px solid var(--wait);border-radius:12px;padding:7px 10px 8px;width:250px;box-shadow:0 0 0 5px var(--wait-soft, rgba(140,106,16,.12)),0 10px 26px var(--shadow, rgba(0,0,0,.1));cursor:pointer;animation:oaskpulse 1.6s ease-in-out infinite}
@keyframes oaskpulse{50%{box-shadow:0 0 0 9px var(--wait-soft, rgba(140,106,16,.12)),0 10px 26px var(--shadow, rgba(0,0,0,.1))}}
.office .askb::after{content:"";position:absolute;left:var(--ax,20%);bottom:-7px;width:11px;height:11px;background:var(--surface);border-right:2px solid var(--wait);border-bottom:2px solid var(--wait);transform:translateX(-50%) rotate(45deg)}
.office .askb .h{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;color:var(--wait)}
.office .askb .h .tag{font-size:10px;color:var(--surface);background:var(--wait);border-radius:4px;padding:0 6px}
.office .askb code{display:block;margin-top:5px;font:11.5px var(--mono, ui-monospace,monospace);background:var(--surface-2);border:1px solid var(--line);border-radius:6px;padding:3px 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.office .askb .go{margin-top:5px;font-size:11px;color:var(--muted)}
.office .askb .b{display:flex;gap:6px;margin-top:7px}
.office .askb .b button{padding:4px 0}
.office .zone{pointer-events:none!important;font:800 11px inherit;font-weight:800;font-size:11px;letter-spacing:.08em;color:color-mix(in srgb,var(--muted) 80%,transparent);white-space:nowrap}
.office .wallbtn{font-size:11px;font-weight:700;padding:2px 9px;border-radius:999px;border:1px solid var(--line);background:color-mix(in srgb,var(--surface) 88%,transparent);color:var(--text);backdrop-filter:blur(6px);box-shadow:0 2px 8px rgba(59,51,96,.1);white-space:nowrap;cursor:pointer}
.office .wallbtn:hover{border-color:var(--accent);color:var(--accent)}
.office .wallbtn.roomsign{display:flex;align-items:center;gap:6px;font-size:12.5px;padding:4px 9px 4px 10px;border-radius:7px;border:0;background:#3a63d8;color:#fff;box-shadow:0 3px 12px rgba(40,60,150,.3)}
.office .wallbtn.roomsign .ask{font-size:11px}
.office .wallbtn.roomsign .go{font-weight:800;opacity:.75;transition:transform .15s}
.office .wallbtn.roomsign:hover{color:#fff;filter:brightness(1.12)}
.office .wallbtn.roomsign:hover .go{transform:translateX(2px);opacity:1}
@media (prefers-reduced-motion:reduce){.office *{animation:none!important}}
`;

const PALETTE = [['#8fb4ff', '#5b83dc'], ['#86dcb0', '#48a878'], ['#c7a8ff', '#9573dc'], ['#ffb37a', '#dc8243'], ['#ff9fb8', '#dc6d8c'], ['#79d6e3', '#43a6b5'], ['#ffd166', '#d9a32a'], ['#b5c46a', '#869636']];
const TH = {
  light: { bg1: '#f6f4fb', bg2: '#d9d5e8', floor: '#ead8c0', slab: '#d8c6ae', wallL: '#ede9f6', wallR: '#e3def1', cap: '#fbfaff', base: '#d8d2e6', frame: '#fbfaf8',
    desk: '#fbf8f3', deskLeg: '#ddd5c8', shelf: '#e6d6c0', sofa: '#a9b8ee', cushion: '#c6d0f6', counter: '#f3efe8', machine: '#e8e5ee', pot: '#e3a07c', leaf: '#7fcf96', leafD: '#57b277',
    rugMeet: '#dde5fb', rugLounge: '#f8e2d0', rugLead: '#f6eed5', rugLib: '#e2eedc', rugPantry: '#f3e8d6', rugMid: '#ebe5f6', chair: '#dcd8e2', metal: '#3d4352', glass: '#dfe8ff', },
  dark: { bg1: '#1d2230', bg2: '#0c0e14', floor: '#3b3f4c', slab: '#262a35', wallL: '#2e3344', wallR: '#282d3c', cap: '#3a4052', base: '#20242f', frame: '#41485a',
    desk: '#555b6b', deskLeg: '#424756', shelf: '#4c443a', sofa: '#4d5c95', cushion: '#62719f', counter: '#525867', machine: '#454a59', pot: '#a86a4c', leaf: '#4f9e69', leafD: '#3c8455',
    rugMeet: '#2f3a5c', rugLounge: '#45382f', rugLead: '#433d2c', rugLib: '#2f3d33', rugPantry: '#3e362b', rugMid: '#342f45', chair: '#4a4f5d', metal: '#2a2e38', glass: '#8fa6e6', },
};
// the dot view's own colours, as in its first sketch: lavender walls, white desks, a violet sofa, rugs in yellow, mint
// and peach; by night the same hues, deeper, not the grey of the clay room's night
const TH_DOT = {
  light: { bg1: '#f6f4fb', bg2: '#d9d5e8', floor: '#d3c6ef', slab: '#a493e0', wallL: '#e6dcff', wallR: '#d4c7f7', cap: '#b4a4ea', base: '#7360c0', frame: '#9481d8',
    desk: '#f1ecff', deskLeg: '#bcaeee', shelf: '#c8b9ef', sofa: '#8572e2', cushion: '#ad9ff2', counter: '#d6cdf0', machine: '#ddd4f6', pot: '#ec9675', leaf: '#6fd39b', leafD: '#3fae78',
    rugMeet: '#c9d8ff', rugLounge: '#ffd98a', rugLead: '#ffbea2', rugLib: '#a3dfcf', rugPantry: '#fff0c4', rugMid: '#ffe0d3', chair: '#5b5196', metal: '#3d3566', glass: '#dcd4ff', },
  dark: { bg1: '#1d2230', bg2: '#0c0e14', floor: '#5a4f86', slab: '#3a3060', wallL: '#4a4278', wallR: '#3f3870', cap: '#6a5ca8', base: '#2e2652', frame: '#6f60b0',
    desk: '#7a70a8', deskLeg: '#5a5088', shelf: '#5d4f8c', sofa: '#5b4bb0', cushion: '#7a6cc8', counter: '#6c6398', machine: '#625a8e', pot: '#a8604c', leaf: '#3f9e6b', leafD: '#2d7d52',
    rugMeet: '#3e4f8a', rugLounge: '#8a6a3a', rugLead: '#8a4f4a', rugLib: '#2f6a5e', rugPantry: '#7a6a4a', rugMid: '#5a4878', chair: '#3a3070', metal: '#252040', glass: '#9a8ef0', },
};
// the office follows the local time, not the page's theme: dawn, morning, noon, afternoon, the sunset, evening, night
// h: the hour; n: how far the room's colours are towards night; sky: top, horizon; sun: strength, colour, path (−1 morning … 1 evening)
const DAY = [
  { h: 0, n: 1, sky: ['#0a1130', '#24305a'], stars: 1, sun: [0.6, '#9fb2ff'], hemi: [0.36, '#8a99d0', '#1a1d26'], env: 0.26, beam: [0.06, '#b9c6ff'], bg: ['#1a1f2d', '#0a0c12'], lights: 1 },
  { h: 4.6, n: 1, sky: ['#0d1534', '#2c3762'], stars: 1, sun: [0.6, '#9fb2ff'], hemi: [0.36, '#8a99d0', '#1a1d26'], env: 0.26, beam: [0.06, '#b9c6ff'], bg: ['#1a1f2d', '#0a0c12'], lights: 1 },
  { h: 5.8, n: 0.6, sky: ['#2e3a6e', '#f0a79c'], stars: 0.3, sun: [1.05, '#ffc2a6'], hemi: [0.62, '#c8b9e2', '#3a3040'], env: 0.36, beam: [0.14, '#ffc9ae'], bg: ['#3b3652', '#191726'], lights: 0.5 },
  { h: 7.2, n: 0.08, sky: ['#8cbef5', '#fde3c8'], stars: 0, sun: [2.0, '#ffeedd'], hemi: [0.95, '#fff6ee', '#dac9b6'], env: 0.5, beam: [0.3, '#fff0d6'], bg: ['#f4f1f8', '#d7d2e5'], lights: 0 },
  { h: 12, n: 0, sky: ['#79b4f7', '#e9f5ff'], stars: 0, sun: [2.4, '#ffffff'], hemi: [1.1, '#ffffff', '#d9c9b4'], env: 0.56, beam: [0.34, '#fff8ea'], bg: ['#f6f4fb', '#d9d5e8'], lights: 0 },
  { h: 15.2, n: 0, sky: ['#8fc0f4', '#f4efe2'], stars: 0, sun: [2.3, '#fff0d4'], hemi: [1.02, '#fffaf2', '#d9c9b4'], env: 0.54, beam: [0.33, '#ffefcf'], bg: ['#f6f3f6', '#dad3e2'], lights: 0 },
  { h: 17.4, n: 0.14, sky: ['#7d9ee0', '#ffd197'], stars: 0, sun: [2.05, '#ffcf8c'], hemi: [0.86, '#ffe6c8', '#d6bea6'], env: 0.48, beam: [0.42, '#ffc784'], bg: ['#f6ebe2', '#dbc8c2'], lights: 0 },
  { h: 18.7, n: 0.45, sky: ['#4a4c92', '#ff8758'], stars: 0.1, sun: [1.45, '#ff985a'], hemi: [0.64, '#eab6a6', '#3e3036'], env: 0.4, beam: [0.32, '#ff9c66'], bg: ['#4c3b50', '#1f1a26'], lights: 0.4 },
  { h: 20, n: 0.86, sky: ['#18214c', '#594a80'], stars: 0.7, sun: [0.72, '#a9b4ff'], hemi: [0.42, '#98a6d8', '#1c1f28'], env: 0.3, beam: [0.08, '#b9c6ff'], bg: ['#1d2230', '#0c0e14'], lights: 1 },
  { h: 24, n: 1, sky: ['#0a1130', '#24305a'], stars: 1, sun: [0.6, '#9fb2ff'], hemi: [0.36, '#8a99d0', '#1a1d26'], env: 0.26, beam: [0.06, '#b9c6ff'], bg: ['#1a1f2d', '#0a0c12'], lights: 1 },
];
// the weather outside (from the server's /api/weather; ?officeWeather=rain shows another): the sun's strength, how
// cloudy and grey the sky is, how much of the beams on the floor are left, rain, snow, fog, lightning
const WX = {
  clear: { sun: 1, cloud: 0, grey: 0, beam: 1 },
  cloudy: { sun: 0.8, cloud: 0.6, grey: 0.15, beam: 0.65 },
  overcast: { sun: 0.55, cloud: 1, grey: 0.55, beam: 0.2 },
  fog: { sun: 0.55, cloud: 0.5, grey: 0.6, beam: 0.15, fog: 1 },
  rain: { sun: 0.45, cloud: 1, grey: 0.62, beam: 0.1, rain: 1 },
  storm: { sun: 0.35, cloud: 1, grey: 0.78, beam: 0.04, rain: 1.7, flash: 1 },
  snow: { sun: 0.65, cloud: 1, grey: 0.45, beam: 0.2, snow: 1 },
};
// the hour and the weather can also be set by hand (the 🕒 button over the room), kept in the browser; real when not set.
// The demo recorder's ?officeHour / ?officeWeather leave it out altogether, so a choice kept here never gets into a reel
const SKY_H = { dawn: 5.9, morning: 8.5, noon: 12, afternoon: 15.2, sunset: 18.7, evening: 20.3, night: 23 };
// how much rain or snow falls (real or chosen): a share of the usual
const SKY_AMT = { light: 0.35, heavy: 2.2 };
const skySet = () => { if (/[?&]office(Hour|Weather)=/.test(location.search)) return { h: null, wx: null, amt: null }; try { const o = JSON.parse(localStorage.getItem('office.sky') || '{}'); return { h: SKY_H[o.h] != null ? o.h : null, wx: WX[o.wx] ? o.wx : null, amt: SKY_AMT[o.amt] ? o.amt : null }; } catch (e) { return { h: null, wx: null, amt: null }; } };
const wxAmt = () => SKY_AMT[skySet().amt] || 1;
function wxKind(w) {
  const q = new URLSearchParams(location.search).get('officeWeather'); if (WX[q]) return q;
  const m = skySet().wx; if (m) return m;
  if (!w?.ok) return 'clear';
  const c = w.code;
  if (c >= 95) return 'storm';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
  if (c === 45 || c === 48) return 'fog';
  return c === 3 ? 'overcast' : c === 1 || c === 2 ? 'cloudy' : 'clear';
}
// the office's decorations by season (the 🎨 button over the room): the icon on the button
const DECOS = { none: '🎨', xmas: '🎄', halloween: '🎃', spring: '🌸' };
const FONT = '"Noto Sans KR",system-ui,"Segoe UI",sans-serif';
const GX = 18, WALL_H = 2.8, DESK_H = 0.62, SEAT_H = 0.38, PER_ROW = 5, SPEED = 2.3;
const COLS = [3.4, 5.8, 8.2, 10.6, 13.0, 15.2];
const LEAD = { seat: [16.45, 2.3], top: { x: 16.8, y: 1.55, w: 1.05, d: 1.5 }, mon: [17.3, 2.3] };
const LIB = [[1.15, 1.15], [1.15, 2.55], [1.15, 3.95], [1.15, 5.35]], WEB = [[7.5, 0.62], [8.7, 0.62], [9.9, 0.62]];
const TO_VIEWER = [1, 1];
const ICON = { shell: '⌨', read: '📖', edit: '✎', search: '🔍', talk: '💬', agent: '🤖', web: '🌐', publish: '📋', skill: '🧩', other: '•' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const angOf = ([dx, dy]) => Math.atan2(dx, dy);
const lerp = (a, b, k) => a + (b - a) * k;
const near = (a, b) => Math.abs(a - b) < 0.06;

export function createOffice(api) {
  if (!document.getElementById('office-css')) { const st = document.createElement('style'); st.id = 'office-css'; st.textContent = CSS; document.head.append(st); }
  const t = api.t;
  const el = document.createElement('div');
  el.className = 'office';
  el.innerHTML = '<div class="ostage"><canvas></canvas><div class="oov"></div><div class="ohudwrap"><div class="ohud"><span class="oname"></span></div><div class="ohud"><button type="button" data-z="out">−</button><span class="ozv"></span><button type="button" data-z="in">+</button></div><div class="ohud opx-t"><button type="button"></button></div><div class="osky"><div class="ohud osky-t"><button type="button" aria-haspopup="true" aria-expanded="false"></button></div><div class="oskypop" hidden></div></div><div class="odeco"><div class="ohud odeco-t"><button type="button" aria-haspopup="true" aria-expanded="false"></button></div><div class="oskypop" hidden></div></div><div class="oslot"></div><div class="ohud oside-t"><button type="button"></button></div></div><div class="ohint"></div></div>'
    + '<aside class="oside"><div class="osel"></div><div class="ofeedbox"><h4></h4><div class="ofeed"></div></div></aside>';
  const stage = el.querySelector('.ostage'), canvas = el.querySelector('canvas'), ov = el.querySelector('.oov'), slot = el.querySelector('.oslot');
  const side = el.querySelector('.oside'), selBox = el.querySelector('.osel'), feedBox = el.querySelector('.ofeed');
  side.querySelector('h4').textContent = t('officeFeed');
  feedBox.innerHTML = `<div class="none">${esc(t('officeFeedNone'))}</div>`;
  el.querySelector('.ohint').textContent = t('officeHint');
  // the side panel (the selected agent and what just happened) folds away for a wider room; the choice is kept
  const sideBtn = el.querySelector('.oside-t button');
  const sideIcon = (open) => `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="11" rx="2"/><path d="M10 2.5v11"/>${open ? '<path d="M5 6l2 2-2 2"/>' : '<path d="M7 6L5 8l2 2"/>'}</svg>`;
  function setSide(open) {
    el.classList.toggle('noside', !open);
    sideBtn.innerHTML = sideIcon(open) + esc(t(open ? 'officeSideHide' : 'officeSideShow'));
    sideBtn.setAttribute('aria-expanded', String(open));
    try { localStorage.setItem('office.side', open ? '1' : '0'); } catch (e) {}
  }
  sideBtn.addEventListener('click', () => setSide(el.classList.contains('noside')));
  setSide((() => { try { return localStorage.getItem('office.side') !== '0'; } catch (e) { return true; } })());
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { el.replaceChildren(Object.assign(document.createElement('div'), { className: 'onogl', textContent: t('officeNoGL') })); return { el, slot: document.createElement('div'), update() {}, wake() {} }; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  // the hour (?officeHour=18.7 shows another one), and the light it gives: each value eased between the two marks around it
  // the clock on the wall keeps the real time when the hour is set by hand (only the demo's ?officeHour moves it)
  const clockHour = () => { const q = +new URLSearchParams(location.search).get('officeHour'); if (q >= 0 && q < 24 && location.search.includes('officeHour')) return q; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  const hourNow = () => { const m = skySet().h; return m ? SKY_H[m] : clockHour(); };
  const ca = new THREE.Color(), cb = new THREE.Color();
  const mixC = (x, y, f) => '#' + ca.set(x).lerp(cb.set(y), f).getHexString();
  function dayAt(h) {
    let i = 0; while (i < DAY.length - 2 && DAY[i + 1].h <= h) i++;
    const A = DAY[i], B = DAY[i + 1], f0 = Math.min(1, Math.max(0, (h - A.h) / (B.h - A.h))), f = f0 * f0 * (3 - 2 * f0);
    const mix = (x, y) => (typeof x === 'number' ? x + (y - x) * f : typeof x === 'string' ? mixC(x, y, f) : x.map((v, k) => mix(v, y[k])));
    const o = {}; for (const k of Object.keys(A)) o[k] = mix(A[k], B[k]);
    o.h = h; return o;
  }
  let day = dayAt(hourNow()), theme = day.n > 0.5 ? 'dark' : 'light';
  let wxNow = null, wx = WX[wxKind(null)], wxAt = 0, wxShown = null;
  async function wxFetch() { wxAt = Date.now(); try { wxNow = await (await fetch('/api/weather')).json(); } catch (e) { wxNow = null; } wx = WX[wxKind(wxNow)]; applyTheme(); clockSec = -1; }
  let PX = (() => { try { return localStorage.getItem('office.px') === '1'; } catch (e) { return false; } })();   // the dot view
  const C = (k) => { const T = PX ? TH_DOT : TH; return day.n <= 0 ? T.light[k] : day.n >= 1 ? T.dark[k] : mixC(T.light[k], T.dark[k], day.n); };
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 300);
  const hemi = new THREE.HemisphereLight(); scene.add(hemi);
  const sun = new THREE.DirectionalLight(); sun.castShadow = true; scene.add(sun, sun.target);
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 5; sun.shadow.blurSamples = 16;

  /* ── materials and textures ── */
  const themed = [], matCache = new Map(), gcache = new Map();
  // clay: a soft rough surface with a faint coat, so the rounded edges catch the light
  function M(key, o = {}) {
    const id = key + JSON.stringify(o); if (matCache.has(id)) return matCache.get(id);
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.62, metalness: 0, clearcoat: 0.18, clearcoatRoughness: 0.5, ...o });
    if (TH.light[key]) { m.color.set(C(key)); themed.push([m, key]); } else m.color.set(key);
    matCache.set(id, m); return m;
  }
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = maxAniso; return tx; }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const glowTex = tex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const beamTex = tex(64, 256, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  function skyDraw(g, w, h) {
    const r = g.createLinearGradient(0, 0, 0, h), grey = mixC('#a9b1bc', '#262a33', day.n);
    r.addColorStop(0, mixC(day.sky[0], grey, wx.grey)); r.addColorStop(1, mixC(day.sky[1], grey, wx.grey)); g.fillStyle = r; g.fillRect(0, 0, w, h);
    seed = 11;
    if (day.stars > 0.02 && wx.cloud < 0.9) { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { g.globalAlpha = (0.3 + rnd() * 0.6) * day.stars; g.fillRect(rnd() * w, rnd() * h * 0.7, 1.5, 1.5); } g.globalAlpha = 1; }
    // the sun crosses from left to right between six and seven; the moon after dark
    const up = (day.h - 6) / 13, night = day.n > 0.7;
    if (wx.grey < 0.5 && (night || (up > -0.05 && up < 1.05))) {
      const u = night ? 0.72 : Math.min(1, Math.max(0, up)), x = w * (0.1 + 0.8 * u), y = night ? h * 0.22 : h * (0.75 - Math.sin(Math.PI * u) * 0.6);
      const glow = g.createRadialGradient(x, y, 0, x, y, night ? 26 : 46);
      glow.addColorStop(0, night ? 'rgba(235,240,255,.55)' : 'rgba(255,250,235,.9)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = glow; g.fillRect(x - 50, y - 50, 100, 100);
      g.fillStyle = night ? '#eef1ff' : mixC('#fff7e0', '#ffb070', Math.max(0, Math.abs(u - 0.5) * 2 - 0.5) * 2); g.beginPath(); g.arc(x, y, night ? 9 : 12, 0, 7); g.fill();
      if (night) { g.fillStyle = day.sky[0]; g.beginPath(); g.arc(x + 4, y - 3, 8, 0, 7); g.fill(); }
    }
    seed = 23;
    // clouds: a few white ones on a clear day; more, bigger and greyer as it clouds over, dark ones at night
    const ca = wx.cloud ? 0.85 : 0.85 * Math.max(0, 1 - day.n / 0.6);
    if (ca > 0.01) {
      g.fillStyle = mixC(mixC('#ffffff', '#4a5163', day.n), mixC('#9ea5af', '#3a3f4a', day.n), wx.grey * 0.7); g.globalAlpha = ca;
      for (let i = 0, n = 5 + Math.round(wx.cloud * 11); i < n; i++) { const x = rnd() * w * 1.1 - 20, y = h * (0.12 + rnd() * (0.3 + wx.cloud * 0.25)), s = (18 + rnd() * 22) * (1 + wx.cloud * 0.6); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + k * s * 0.6, y - (k % 2) * s * 0.3, s * 0.55, 0, 7); g.fill(); } }
      g.globalAlpha = 1;
    }
    seed = 37;
    const city = mixC('#c9d9ee', '#1f2745', day.n);
    for (let i = 0; i < 9; i++) {
      const bw = 30 + rnd() * 50, bh = 40 + rnd() * 90, bx = i * w / 8 - 10;
      g.fillStyle = city; g.fillRect(bx, h - bh, bw, bh);
      if (day.lights > 0.02) for (let yy = h - bh + 6; yy < h - 6; yy += 9) for (let xx = bx + 4; xx < bx + bw - 6; xx += 8) if (rnd() < 0.42) { g.fillStyle = `rgba(255,214,140,${(0.45 + rnd() * 0.5) * day.lights})`; g.fillRect(xx, yy, 4, 5); }
    }
    if (wx.fog) { const f = g.createLinearGradient(0, h * 0.2, 0, h); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, mixC('#e9ecf0', '#4a505c', day.n)); g.fillStyle = f; g.fillRect(0, 0, w, h); }
    if (wx.snow) { g.fillStyle = mixC('#f6f8fb', '#9aa3b4', day.n); g.fillRect(0, h - 5, w, 5); }
  }
  const skyTex = tex(512, 256, skyDraw);
  const wrap = (tx) => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx; };
  const rainTex = wrap(tex(128, 256, (g, w, h) => { seed = 41; g.strokeStyle = 'rgba(225,235,255,.8)'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 20; i++) { const x = rnd() * w, y = rnd() * h, l = 34 + rnd() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.22, y + l); g.stroke(); } }));
  rainTex.repeat.set(1, 0.5);   // its tile is twice as tall as wide
  const snowTex = wrap(tex(128, 128, (g, w, h) => { seed = 43; g.fillStyle = 'rgba(255,255,255,.92)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 4 + rnd() * 4, 0, 7); g.fill(); } }));
  const wxMat = new THREE.MeshBasicMaterial({ map: rainTex, transparent: true, depthWrite: false, toneMapped: false });
  let wxPlanes = [], skyMats = [], flashAt = 0, flashNext = 0, hemiBase = 1;
  const RAIN_N = 1500, SNOW_N = 1000, AMT_MAX = 2.2;
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.ceil(RAIN_N * AMT_MAX) * 6), 3));
  const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#8c9ab3', transparent: true, opacity: 0.5, depthWrite: false }));
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.ceil(SNOW_N * AMT_MAX) * 3), 3));
  const snowPts = new THREE.Points(snowGeo, new THREE.PointsMaterial({ map: glowTex, color: '#ffffff', size: 10, sizeAttenuation: false, transparent: true, depthWrite: false }));
  for (const o of [rainLines, snowPts]) { o.frustumCulled = false; o.visible = false; o.userData.noAO = 1; scene.add(o); }
  let drops = [];
  // where they fall: a wide box round the building, none inside it (it has walls, not a roof, but no rain indoors)
  function wxField() {
    const n = Math.round((wx.snow ? SNOW_N : wx.rain ? RAIN_N * Math.min(1, 0.6 + 0.25 * wx.rain) : 0) * wxAmt());
    drops = [];
    for (let i = 0; i < n; i++) {
      let x, z; do { x = -14 + Math.random() * (B.w + 28); z = -14 + Math.random() * (B.d + 28); } while (x > -0.7 && x < B.w + 0.5 && z > -0.7 && z < B.d + 0.5);
      drops.push({ x, z, y: -4 + Math.random() * 17, v: 0.8 + Math.random() * 0.4, p: Math.random() * 6 });
    }
    rainLines.visible = !!wx.rain && n > 0; snowPts.visible = !!wx.snow && n > 0;
    rainGeo.setDrawRange(0, wx.rain ? n * 2 : 0); snowGeo.setDrawRange(0, wx.snow ? n : 0);
  }
  function wxStep(dt, t) {
    if (!drops.length) return;
    if (wx.rain) {
      const a = rainGeo.attributes.position.array, sp = 13 * wx.rain;
      drops.forEach((d, i) => { d.y -= sp * d.v * dt; d.x += 0.9 * dt; if (d.y < -4) { d.y += 17; d.x -= 15 * 0.9 / sp; } const j = i * 6; a[j] = d.x; a[j + 1] = d.y; a[j + 2] = d.z; a[j + 3] = d.x - 0.07; a[j + 4] = d.y + 0.5; a[j + 5] = d.z; });
      rainGeo.attributes.position.needsUpdate = true;
    } else if (wx.snow) {
      const a = snowGeo.attributes.position.array;
      drops.forEach((d, i) => { d.y -= 1.0 * d.v * dt; if (d.y < -4) d.y += 17; const j = i * 3; a[j] = d.x + Math.sin(t * 0.8 + d.p) * 0.35; a[j + 1] = d.y; a[j + 2] = d.z + Math.cos(t * 0.6 + d.p) * 0.25; });
      snowGeo.attributes.position.needsUpdate = true;
    }
  }
  // a window's sheet of weather, just inside its sky (nx, nz: towards the room)
  // its texture tiled at one size on every window (stretched once over each, a wide one smeared its drops sideways)
  const WX_TILE = 0.8;
  function wxOver(W, sky, nx, nz) {
    const geo = sky.geometry.clone(), uv = geo.attributes.uv, { width, height } = sky.geometry.parameters; trash.push(geo);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / WX_TILE, uv.getY(i) * height / WX_TILE);
    const m = new THREE.Mesh(geo, wxMat); m.position.copy(sky.position); m.position.x += nx; m.position.z += nz; m.rotation.copy(sky.rotation); m.userData.noAO = 1; m.renderOrder = 2; m.visible = !!(wx.rain || wx.snow); W.add(m); wxPlanes.push(m); }
  // a digital clock on the wall: the real time in seven-segment digits, the eyes' colour, the colon blinking each second
  const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
  function seg7(g, x, y, w, h, th, d, on, off) {
    const H = h / 2, s = { a: [x + th * 0.6, y, w - th * 1.2, th], d: [x + th * 0.6, y + h - th, w - th * 1.2, th], g: [x + th * 0.6, y + H - th / 2, w - th * 1.2, th],
      f: [x, y + th * 0.6, th, H - th * 0.9], b: [x + w - th, y + th * 0.6, th, H - th * 0.9], e: [x, y + H + th * 0.3, th, H - th * 0.9], c: [x + w - th, y + H + th * 0.3, th, H - th * 0.9] };
    for (const k of 'abcdefg') { const lit = SEG[d].includes(k); g.fillStyle = lit ? on : off; g.shadowColor = on; g.shadowBlur = lit ? 16 : 0; rr(g, ...s[k], th / 2); g.fill(); }
    g.shadowBlur = 0;
  }
  const clockTex = tex(512, 200, () => {});
  let clockSec = -1;
  function drawClock(now) {
    const g = clockTex.image.getContext('2d'), w = 512, h = 200, on = '#8ef4ff', off = 'rgba(142,244,255,.07)';
    g.fillStyle = '#0f1218'; g.fillRect(0, 0, w, h);
    const p2 = (n) => String(n).padStart(2, '0'), hh = p2(now.getHours()), mm = p2(now.getMinutes()), ss = p2(now.getSeconds());
    const dw = 70, dh = 130, th = 13, y = 35;
    let x = 30;
    seg7(g, x, y, dw, dh, th, +hh[0], on, off); x += dw + 18; seg7(g, x, y, dw, dh, th, +hh[1], on, off); x += dw + 14;
    g.fillStyle = now.getSeconds() % 2 ? off : on; g.shadowColor = on; g.shadowBlur = now.getSeconds() % 2 ? 0 : 14;
    rr(g, x + 4, y + dh * 0.28, 15, 15, 4); g.fill(); rr(g, x + 4, y + dh * 0.62, 15, 15, 4); g.fill(); g.shadowBlur = 0; x += 30;
    seg7(g, x, y, dw, dh, th, +mm[0], on, off); x += dw + 18; seg7(g, x, y, dw, dh, th, +mm[1], on, off); x += dw + 22;
    seg7(g, x, y + dh - 62, 34, 62, 7, +ss[0], on, off); seg7(g, x + 42, y + dh - 62, 34, 62, 7, +ss[1], on, off);
    if (wxNow?.ok) { g.fillStyle = on; g.shadowColor = on; g.shadowBlur = 10; g.font = '800 50px ui-monospace,Consolas,monospace'; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText(Math.round(wxNow.temp) + '°', x + 84, y - 14); g.shadowBlur = 0; g.textAlign = 'left'; }
    clockTex.needsUpdate = true;
  }
  // its case on a wall facing +z (plan x1..x2, height z1..z2)
  function clockOn(W, x1, x2, z1, z2) {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false }), geo = new THREE.PlaneGeometry(x2 - x1, z2 - z1); trash.push(mat, geo);
    mesh(g, rbox(x2 - x1 + 0.12, z2 - z1 + 0.12, 0.08, 0.04), M('#262b36', { roughness: 0.35, clearcoat: 0.6 }), 0, 0, 0);
    mesh(g, geo, mat, 0, 0, 0.042, { cast: false }).userData.noAO = 1;
    g.position.set((x1 + x2) / 2, (z1 + z2) / 2, 0.04); W.add(g);
  }
  const bgGrey = () => mixC(wx.fog ? '#e4e7ec' : wx.snow ? '#a9b4c4' : '#aeb5bf', '#191c23', day.n);
  function bgDraw(g, w, h) { const r = g.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, w * 0.75), k = Math.min(0.85, wx.grey * 0.9); const bg = PX ? [mixC(day.bg[0], '#e8e0fb', 1 - day.n), mixC(day.bg[1], '#c9bdee', 1 - day.n)] : day.bg; r.addColorStop(0, mixC(bg[0], bgGrey(), k)); r.addColorStop(1, mixC(bg[1], bgGrey(), k)); g.fillStyle = r; g.fillRect(0, 0, w, h); }
  const bgTex = tex(512, 512, bgDraw);
  scene.background = bgTex;

  function rbox(w, h, d, r = 0.04) { r = Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)); const k = [w, h, d, r].map((v) => v.toFixed(3)).join(); if (!gcache.has(k)) gcache.set(k, new RoundedBoxGeometry(w, h, d, 4, r)); return gcache.get(k); }
  const cylG = (rt, rb, h, s = 28) => { const k = 'c' + [rt, rb, h, s].join(); if (!gcache.has(k)) gcache.set(k, new THREE.CylinderGeometry(rt, rb, h, s)); return gcache.get(k); };
  const sphG = (r) => { const k = 's' + r; if (!gcache.has(k)) gcache.set(k, new THREE.SphereGeometry(r, 28, 20)); return gcache.get(k); };
  function mesh(parent, geo, mat, x = 0, y = 0, z = 0, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; parent.add(m); return m; }
  // a box by its plan corner: plan x → x, plan y → z, height → y
  const pbox = (p, x, y, z, w, d, h, mat, r = 0.04, o) => mesh(p, rbox(w, h, d, r), mat, x + w / 2, z + h / 2, y + d / 2, o);
  const pcyl = (p, x, y, z, r, h, mat, o) => mesh(p, cylG(r, r, h), mat, x, z + h / 2, y, o);

  /* ── the plan: desk rows grow with the crew; everything south of them moves down ── */
  const L = { rows: 0, GY: 13, dy: 0, desks: [], ROWS: [] };
  const B = { w: GX, d: 13 };   // what is drawn: the room (GX × L.GY) or the building
  let MODE = 'room';            // 'room': one project's office; 'bldg': every project a room in one building
  const S = (y) => y + L.dy;   // a place south of the desks
  function layout(rows) {
    L.rows = rows; L.dy = 2.8 * (rows - 2); L.GY = 13 + L.dy; B.w = GX; B.d = L.GY;
    L.desks = []; for (let r = 0; r < rows; r++) for (let c = 0; c < PER_ROW; c++) L.desks.push([3.8 + c * 2.4, 2.2 + r * 2.8]);
    L.ROWS = [...Array.from({ length: rows }, (_, r) => 1.0 + r * 2.8), S(6.7)];
  }
  // each desk: the seat on its left, the top to its right, the screen beside the face (so it never hides it)
  const deskOf = (i) => { const [X, Y] = L.desks[i]; return { X, Y, seat: [X + 0.25, Y + 0.4], top: { x: X + 0.6, y: Y - 0.15, w: 0.9, d: 1.1 }, mon: [X + 1.02, Y + 0.4] }; };
  const PANTRY = () => [[1.55, S(8.75)], [1.55, S(9.85)]], SOFA = () => [[1.65, S(12.1)], [3.05, S(12.1)]], BEAN = () => [[7.6, S(9.3)], [9.0, S(9.9)], [8.1, S(10.9)]];
  // the assistant's desk in the room: by the way in, on the east side
  const recDesk = () => { const X = 16.2, Y = S(5.9); return { X, Y, seat: [X + 0.25, Y + 0.4], top: { x: X + 0.6, y: Y - 0.15, w: 0.9, d: 1.1 }, mon: [X + 1.02, Y + 0.4] }; };
  function spotOf(a, place) {
    if (MODE === 'bldg') return bspot(a, place);
    const k = place.split(':')[0], arg = place.slice(k.length + 1), i = +arg;
    if (k === 'reception') { const d = recDesk(); return { p: d.seat, via: [[d.X - 0.4, d.seat[1]], [d.X - 0.4, L.ROWS.at(-1)]], face: [1, 0], lift: SEAT_H, seat: true }; }
    if (k === 'secvisit') {
      // beside the one it came about: at the leader's corner, or by the desk
      const to = agents.get(arg);
      if (!to || to.leader) return { p: [16.75, 4.4], via: [[15.95, 4.4], [15.95, L.ROWS.at(-1)]], face: [0, -1], lift: 0 };
      const d = deskOf(to.desk); return { p: [d.seat[0] + 0.7, d.Y + 1.2], via: [[d.X - 0.4, d.Y + 1.2]], face: [0, -1], lift: 0 };
    }
    if (k === 'desk') { const d = deskOf(a.desk); return { p: d.seat, via: [[d.X - 0.4, d.seat[1]]], face: [1, 0], lift: SEAT_H, seat: true }; }
    if (k === 'lead') return { p: LEAD.seat, via: [[15.95, LEAD.seat[1]], [15.95, L.ROWS.at(-1)]], face: [1, 0], lift: SEAT_H, seat: true };
    if (k === 'lib') { const p = LIB[i]; return { p, via: [[COLS[0], p[1]]], face: [-1, 0], lift: 0 }; }
    if (k === 'web') { const p = WEB[i]; return { p, via: [[p[0], L.ROWS[0]]], face: [0, -1], lift: 0 }; }
    if (k === 'pantry') { const p = PANTRY()[i]; return { p, via: [[p[0], L.ROWS.at(-1)]], face: [-1, 0], lift: 0 }; }
    if (k === 'sofa') { const p = SOFA()[i]; return { p, via: [[p[0], S(11.15)], [5.0, S(11.15)], [5.0, L.ROWS.at(-1)]], face: [0, 1], lift: 0.44 }; }
    if (k === 'bean') { const p = BEAN()[i]; return { p: [p[0] + 0.05, p[1] + 0.05], via: [[p[0] + 0.05, L.ROWS.at(-1)]], face: TO_VIEWER, lift: 0.3 }; }
    if (k === 'visitlead') return { p: [16.45 + i * 0.55, 3.6], via: [[15.95, 3.6], [15.95, L.ROWS.at(-1)]], face: [0, -1], lift: 0 };
    if (k === 'visit') { const d = deskOf(i); return { p: [d.seat[0] + 0.05, d.Y + 1.2], via: [[d.X - 0.4, d.Y + 1.2]], face: [0, -1], lift: 0 }; }
    return { p: a.pos, via: [], face: TO_VIEWER, lift: 0 };
  }
  function lanePath(Sp, E) {
    const ROWS = L.ROWS, nodes = []; ROWS.forEach((r) => COLS.forEach((c) => nodes.push([c, r])));
    const si = nodes.push(Sp) - 1, ei = nodes.push(E) - 1, adj = nodes.map(() => []);
    const link = (i, j) => { const d = Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]); adj[i].push([j, d]); adj[j].push([i, d]); };
    ROWS.forEach((r, ri) => COLS.forEach((c, ci) => { const i = ri * COLS.length + ci; if (ci + 1 < COLS.length) link(i, i + 1); if (ri + 1 < ROWS.length) link(i, i + COLS.length); }));
    const attach = (k) => {
      const [x, y] = nodes[k];
      const ri = ROWS.findIndex((r) => near(r, y)); if (ri >= 0) { let Lc = -1, R = -1; COLS.forEach((c, ci) => { if (c <= x + 0.001) Lc = ci; if (c >= x - 0.001 && R < 0) R = ci; }); [Lc, R].forEach((ci) => { if (ci >= 0) link(k, ri * COLS.length + ci); }); }
      const ci = COLS.findIndex((c) => near(c, x)); if (ci >= 0) { let Up = -1, Dn = -1; ROWS.forEach((r, rj) => { if (r <= y + 0.001) Up = rj; if (r >= y - 0.001 && Dn < 0) Dn = rj; }); [Up, Dn].forEach((rj) => { if (rj >= 0) link(k, rj * COLS.length + ci); }); }
    };
    attach(si); attach(ei);
    if ((near(Sp[1], E[1]) && ROWS.some((r) => near(r, Sp[1]))) || (near(Sp[0], E[0]) && COLS.some((c) => near(c, Sp[0])))) link(si, ei);
    const dist = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = new Set(); dist[si] = 0;
    for (;;) { let u = -1; dist.forEach((d, i) => { if (!done.has(i) && d < Infinity && (u < 0 || d < dist[u])) u = i; }); if (u < 0 || u === ei) break; done.add(u); for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; } }
    if (dist[ei] === Infinity) return [E];
    const out = []; for (let u = ei; u !== si; u = prev[u]) out.unshift(nodes[u]); return out;
  }

  /* ── the room, built again when the desk rows change ── */
  let world = null, deskScreens = [], ghostDesk = null, trash = [], lampSpots = [];
  const statics = [];   // labels pinned to the room: {el, at, anchor, prio}
  function staticChip(cls, at, anchor, prio, fn, text) {
    const e = document.createElement(fn ? 'button' : 'div'); if (fn) { e.type = 'button'; e.addEventListener('click', fn); }
    e.className = cls; if (text != null) e.textContent = text; ov.prepend(e);
    const s = { el: e, at, anchor, prio, html: '' }; statics.push(s); return s;
  }
  const plateOf = new Map();
  let chairsOf = [];   // {c: a chair, find: who sits in it}
  function clearWorld() {
    decoClear();
    if (world) { scene.remove(world); world.traverse((o) => { if (o.isMesh && o.geometry && !o.geometry.userData.cached) { if (![...gcache.values()].includes(o.geometry)) o.geometry.dispose(); } }); }
    for (let i = themed.length - 1; i >= 0; i--) if (trash.includes(themed[i][0])) themed.splice(i, 1);
    for (const x of trash) x.dispose(); trash = [];
    for (const s of statics) s.el.remove(); statics.length = 0; plateOf.clear();
    deskScreens = []; ghostDesk = null; chairsOf = []; wxPlanes = []; skyMats = []; lampSpots = [];
    const W = world = new THREE.Group(); scene.add(W);
    sunAt(); shadowFit();
    return W;
  }
  // floor: soft planks, neutral so the theme colour tints them
  function planks(GW, GY, keep) {
    const floorTex = keep(tex(2048, Math.min(4096, Math.round(2048 * GY / GW)), (g, w, h) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); seed = 7;
      const pw = h / GY * 0.36;
      for (let y = 0; y < h; y += pw) {
        let x = -rnd() * 300;
        while (x < w) { const len = 180 + rnd() * 260, v = 236 + Math.floor(rnd() * 19); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, len, pw);
          g.globalAlpha = 0.05; for (let k = 0; k < 5; k++) { g.fillStyle = '#000'; g.fillRect(x + rnd() * len * 0.2, y + rnd() * pw, len * (0.5 + rnd() * 0.5), 1); } g.globalAlpha = 1;
          g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y, 2, pw); x += len; }
        g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, y, w, 1.5); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, y + 1.5, w, 1);
      }
    }));
    const floorMat = keep(new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.7, clearcoat: 0.12, clearcoatRoughness: 0.6 })); floorMat.color.set(C('floor')); themed.push([floorMat, 'floor']);
    const slabG = keep(new THREE.BoxGeometry(GW, 0.32, GY));
    const slab = new THREE.Mesh(slabG, [M('slab'), M('slab'), floorMat, M('slab'), M('slab'), M('slab')]); slab.position.set(GW / 2, -0.16, GY / 2); slab.receiveShadow = true; world.add(slab);
  }
  function buildRoom() {
    const W = clearWorld();
    const GY = L.GY, keep = (x) => { trash.push(x); return x; };
    planks(GX, GY, keep);
    // rugs: a soft mat with a stitched edge
    const rug = (x, y, w, d, key) => {
      const tx = keep(tex(Math.round(w * 90), Math.round(d * 90), (g, cw, ch) => { g.fillStyle = '#ececec'; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([2, 9]); g.lineCap = 'round'; rr(g, 16, 16, cw - 32, ch - 32, 14); g.stroke(); }));
      const m = keep(new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.95, sheen: 0.6, sheenRoughness: 0.8 })); m.color.set(C(key)); themed.push([m, key]);
      pbox(W, x, y, 0, w, d, 0.035, m, 0.017, { cast: false });
      lampSpots.push([x + w / 2, y + d / 2]);
    };
    rug(12.95, S(8.95), 4.75, 3.75, 'rugMeet'); rug(0.4, S(10.9), 4.4, 1.95, 'rugLounge'); rug(15.95, 0.35, 1.8, 4.5, 'rugLead'); rug(0.3, 0.35, 2.3, 5.9, 'rugLib'); rug(0.3, S(7.7), 3.6, 2.9, 'rugPantry'); rug(6.4, S(8.0), 5.2, 3.6, 'rugMid');
    // walls with window holes: the back wall (y=0) and the side wall (x=0)
    const T = 0.22, wallR = M('wallR', { roughness: 0.85, clearcoat: 0 }), wallL = M('wallL', { roughness: 0.85, clearcoat: 0 });
    const WINS_Y = [[11.2, 12.4], [12.8, 14.0], [16.0, 16.9], [17.1, 17.85]], WIN_Y_Z = [0.85, 2.45];
    const WINS_X = [[S(10.9), S(12.6)]], WIN_X_Z = [1.2, 2.5];
    const wallRun = (len, wins, zz, put) => { let s = 0; for (const [a, b] of wins) { put(s, a, 0, WALL_H); put(a, b, 0, zz[0]); put(a, b, zz[1], WALL_H); s = b; } put(s, len, 0, WALL_H); };
    const wallPiece = (len, h) => keep(new THREE.BoxGeometry(len, h, T));
    wallRun(GX, WINS_Y, WIN_Y_Z, (a, b, z1, z2) => { if (b - a > 0.001) mesh(W, wallPiece(b - a, z2 - z1), wallR, (a + b) / 2, (z1 + z2) / 2, -T / 2); });
    wallRun(GY, WINS_X, WIN_X_Z, (a, b, z1, z2) => { if (b - a > 0.001) { const m = mesh(W, wallPiece(b - a, z2 - z1), wallL, -T / 2, (z1 + z2) / 2, (a + b) / 2); m.rotation.y = Math.PI / 2; } });
    pbox(W, -T, -T, 0, T, T, WALL_H, wallL, 0.005);
    pbox(W, -T - 0.04, -T - 0.04, WALL_H, GX + T + 0.04, T + 0.08, 0.09, M('cap'), 0.03); pbox(W, -T - 0.04, -0.04, WALL_H, T + 0.08, GY + 0.04, 0.09, M('cap'), 0.03);
    pbox(W, 0, 0, 0, GX, 0.035, 0.12, M('base'), 0.012, { cast: false }); pbox(W, 0, 0, 0, 0.035, GY, 0.12, M('base'), 0.012, { cast: false });
    // windows: a frame, a mullion, the sky behind
    const skyBasic = new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }); keep(skyBasic); skyMats.push(skyBasic);
    const frame = M('frame', { roughness: 0.4, clearcoat: 0.4 });
    for (const [a, b] of WINS_Y) {
      const [z1, z2] = WIN_Y_Z, m = (a + b) / 2;
      wxOver(W, mesh(W, keep(new THREE.PlaneGeometry(b - a, z2 - z1)), skyBasic, m, (z1 + z2) / 2, -T + 0.02, { cast: false, recv: false }), 0, 0.03);
      pbox(W, a - 0.04, -T - 0.02, z1 - 0.06, b - a + 0.08, T + 0.08, 0.07, frame, 0.025); pbox(W, a - 0.04, -T - 0.02, z2 - 0.01, b - a + 0.08, T + 0.04, 0.07, frame, 0.025);
      pbox(W, a - 0.05, -T - 0.02, z1, 0.06, T + 0.04, z2 - z1, frame, 0.02); pbox(W, b - 0.01, -T - 0.02, z1, 0.06, T + 0.04, z2 - z1, frame, 0.02); pbox(W, m - 0.025, -0.12, z1, 0.05, 0.06, z2 - z1, frame, 0.015); pbox(W, a, -0.12, (z1 + z2) / 2, b - a, 0.06, 0.045, frame, 0.015);
    }
    for (const [a, b] of WINS_X) {
      const [z1, z2] = WIN_X_Z, m = (a + b) / 2;
      const p = mesh(W, keep(new THREE.PlaneGeometry(b - a, z2 - z1)), skyBasic, -T + 0.02, (z1 + z2) / 2, m, { cast: false, recv: false }); p.rotation.y = Math.PI / 2; wxOver(W, p, 0.03, 0);
      pbox(W, -T - 0.02, a - 0.04, z1 - 0.06, T + 0.08, b - a + 0.08, 0.07, frame, 0.025); pbox(W, -T - 0.02, a - 0.04, z2 - 0.01, T + 0.04, b - a + 0.08, 0.07, frame, 0.025);
      pbox(W, -T - 0.02, a - 0.05, z1, T + 0.04, 0.06, z2 - z1, frame, 0.02); pbox(W, -T - 0.02, b - 0.01, z1, T + 0.04, 0.06, z2 - z1, frame, 0.02); pbox(W, -0.12, m - 0.025, z1, 0.06, 0.05, z2 - z1, frame, 0.015);
    }
    // sunlight through the windows, laid on the floor
    const beamMat = keep(new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: day.beam[0] * wx.beam, color: day.beam[1] })); beamMat.userData.beam = 1;
    const beam = (p) => { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap(([x, y]) => [x, 0.045, y]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 2, 1, 0, 3, 2]); const m = new THREE.Mesh(g, beamMat); m.userData.noAO = 1; W.add(m); };
    for (const [a, b] of WINS_Y) beam([[a, 0], [b, 0], [b + 1.5, 3.3], [a + 1.5, 3.3]]);
    for (const [a, b] of WINS_X) beam([[0, a], [0, b], [3.2, b + 1.1], [3.2, a + 1.1]]);
    // wall pictures: a texture on a framed panel, all inside its frame
    const wallPanel = (x1, x2, z1, z2, draw, { side = 'y', bezel = frame, emissive = false, px = 420 } = {}) => {
      const w = x2 - x1, h = z2 - z1, tx = keep(tex(Math.round(w * px), Math.round(h * px), draw));
      const mat = keep(emissive ? new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8 }));
      const g = new THREE.Group();
      mesh(g, rbox(w + 0.12, h + 0.12, 0.06, 0.04), bezel, 0, 0, 0);
      const f = mesh(g, keep(new THREE.PlaneGeometry(w, h)), mat, 0, 0, 0.032, { cast: false }); if (emissive) f.userData.noAO = 1;
      if (side === 'y') g.position.set((x1 + x2) / 2, (z1 + z2) / 2, 0.035); else { g.position.set(0.035, (z1 + z2) / 2, (x1 + x2) / 2); g.rotation.y = Math.PI / 2; }
      W.add(g); return mat;
    };
    // the task board
    wallPanel(3.6, 6.3, 0.85, 2.3, (g, w, h) => {
      g.fillStyle = '#fffdf8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#4a5160'; g.font = `800 ${h * 0.1}px ${FONT}`; g.fillText(t('officeBoardTitle'), w * 0.05, h * 0.15);
      const cols = [[t('officeTodo'), ['#ffe7a3', '#ffe7a3']], [t('officeDoing'), ['#cfe0ff', '#ffd7a8', '#cfe0ff']], [t('officeDone'), ['#cdeedd', '#cdeedd', '#cdeedd']]];
      const cw = (w * 0.9) / 3; seed = 3;
      cols.forEach(([n, cs], i) => {
        const x0 = w * 0.05 + i * cw;
        g.fillStyle = '#8d95a3'; g.font = `700 ${h * 0.065}px ${FONT}`; g.fillText(n, x0 + cw * 0.06, h * 0.27);
        if (i) g.fillRect(x0 - 1, h * 0.22, 2, h * 0.7);
        cs.forEach((c, k) => {
          const nx = x0 + cw * 0.08, ny = h * 0.33 + k * h * 0.2, nw = cw * 0.8, nh = h * 0.15;
          g.save(); g.translate(nx + nw / 2, ny + nh / 2); g.rotate((rnd() - 0.5) * 0.06); g.shadowColor = 'rgba(60,50,90,.18)'; g.shadowBlur = 6; g.shadowOffsetY = 2; g.fillStyle = c; rr(g, -nw / 2, -nh / 2, nw, nh, 5); g.fill(); g.shadowColor = 'transparent';
          g.fillStyle = 'rgba(60,70,90,.35)'; rr(g, -nw / 2 + 8, -nh / 2 + 9, nw * 0.62, 5, 2.5); g.fill(); rr(g, -nw / 2 + 8, -nh / 2 + 20, nw * 0.4, 5, 2.5); g.fill(); g.restore();
        });
      });
    }, { px: 380 });
    // the shared browser — the "internet"
    const browser = wallPanel(6.85, 10.55, 0.85, 2.42, (g, w, h) => {
      g.fillStyle = '#f4f6fd'; g.fillRect(0, 0, w, h); g.fillStyle = '#dfe4f1'; g.fillRect(0, 0, w, h * 0.1);
      ['#ff7a8a', '#ffd166', '#86dcb0'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(h * 0.05 + i * h * 0.06, h * 0.05, h * 0.018, 0, 7); g.fill(); });
      g.fillStyle = '#fff'; g.strokeStyle = '#c8cdd8'; g.lineWidth = 2; rr(g, w * 0.2, h * 0.16, w * 0.55, h * 0.085, h * 0.04); g.fill(); g.stroke();
      g.strokeStyle = '#8d95a3'; g.lineWidth = 3; g.beginPath(); g.arc(w * 0.2 + h * 0.045, h * 0.2, h * 0.018, 0, 7); g.stroke();
      g.fillStyle = '#3a63d8'; rr(g, w * 0.05, h * 0.33, w * 0.28, h * 0.06, h * 0.03); g.fill();
      g.fillStyle = '#b8bfcc'; [[0.62, 0.46], [0.5, 0.56], [0.57, 0.66], [0.44, 0.76], [0.52, 0.86]].forEach(([ww, y]) => { rr(g, w * 0.05, h * y, w * ww, h * 0.035, h * 0.018); g.fill(); });
      g.fillStyle = '#e3e9fb'; rr(g, w * 0.72, h * 0.33, w * 0.23, h * 0.58, 10); g.fill(); g.fillStyle = '#c9d4f4'; rr(g, w * 0.75, h * 0.38, w * 0.17, h * 0.2, 8); g.fill();
    }, { bezel: M('#262b36', { roughness: 0.35, clearcoat: 0.6 }), emissive: true, px: 340 });
    browser.color.setScalar(0.92);
    clockOn(W, 14.35, 15.6, 1.75, 2.24);
    // artifacts: framed posters on the side wall, over the pantry
    wallPanel(S(6.6), S(7.7), 1.05, 2.35, (g, w, h) => { g.fillStyle = '#e9eefc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a63d8'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); [[0.1, 0.75], [0.3, 0.5], [0.48, 0.62], [0.7, 0.3], [0.9, 0.42]].forEach(([x, y], i) => (i ? g.lineTo(w * x, h * y) : g.moveTo(w * x, h * y))); g.stroke(); g.fillStyle = '#b9c8f2'; [0.2, 0.4, 0.6, 0.8].forEach((x) => { rr(g, w * x - 12, h * 0.85, 24, h * 0.08, 4); g.fill(); }); }, { side: 'x' });
    wallPanel(S(8.0), S(9.0), 1.6, 2.35, (g, w, h) => { g.fillStyle = '#fde9e1'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2a58a'; g.beginPath(); g.arc(w / 2, h * 0.45, h * 0.26, 0, 7); g.fill(); g.fillStyle = '#f7c6b4'; g.fillRect(0, h * 0.78, w, h * 0.22); }, { side: 'x' });
    wallPanel(S(8.0), S(9.0), 1.0, 1.42, (g, w, h) => { g.fillStyle = '#e3f5ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#7cc79a'; rr(g, w * 0.1, h * 0.25, w * 0.7, h * 0.16, 6); g.fill(); rr(g, w * 0.1, h * 0.55, w * 0.5, h * 0.16, 6); g.fill(); }, { side: 'x' });
    // library: four bookcases on the side wall, books on each shelf
    const spines = ['#8fb4ff', '#ff9fb8', '#ffd166', '#86dcb0', '#c7a8ff', '#ffb37a', '#79d6e3', '#f4f1ea'];
    const books = []; seed = 5; libParts = [];
    LIB.forEach(([, sy]) => {
      const y = sy - 0.6, d = 1.22, x = 0.04, w = 0.5, h = 2.25, sh = M('shelf');
      libParts.push(pbox(W, x, y, 0, 0.06, d, h, sh, 0.02), pbox(W, x, y, 0, w, 0.05, h, sh, 0.02), pbox(W, x, y + d - 0.05, 0, w, 0.05, h, sh, 0.02), pbox(W, x, y, h - 0.05, w + 0.02, d, 0.06, sh, 0.025));
      for (let lv = 0; lv < 5; lv++) {
        const z = 0.05 + lv * 0.44; libParts.push(pbox(W, x, y, z, w, d, 0.04, sh, 0.015));
        if (lv === 4) continue; let yy = y + 0.07;
        while (yy < y + d - 0.12) { const bw = 0.05 + rnd() * 0.04, bh = 0.26 + rnd() * 0.1; books.push({ x: x + 0.08 + rnd() * 0.06, y: yy, z: z + 0.04, w: 0.3, d: bw, h: bh, c: spines[Math.floor(rnd() * spines.length)], lean: rnd() < 0.08 }); yy += bw + 0.008; if (rnd() < 0.06) yy += 0.1; }
      }
    });
    {
      const im = new THREE.InstancedMesh(rbox(1, 1, 1, 0.06), keep(new THREE.MeshPhysicalMaterial({ roughness: 0.55, clearcoat: 0.2 })), books.length), o = new THREE.Object3D(), col = new THREE.Color();
      books.forEach((b, i) => { o.position.set(b.x + b.w / 2, b.z + b.h / 2, b.y + b.d / 2); o.rotation.set(b.lean ? 0.18 : 0, 0, 0); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set(b.c)); });
      im.castShadow = im.receiveShadow = true; W.add(im); libParts.push(im); trash.push({ dispose: () => im.dispose() });
    }
    // the bookcases as one thing to click: the project's folder, to look through
    if (api.files) {
      const y1 = LIB[0][1] - 0.6, y2 = LIB[LIB.length - 1][1] + 0.62;
      const hit = mesh(W, keep(new THREE.BoxGeometry(0.6, 2.3, y2 - y1)), keep(new THREE.MeshBasicMaterial({ visible: false })), 0.3, 1.15, (y1 + y2) / 2, { cast: false, recv: false });
      libHits = [hit];
      staticChip('wallbtn', [0.05, 2.55, (y1 + y2) / 2], 'bottom', 4, () => api.files(), '📚 ' + t('officeLib')).el.title = t('officeLibTip');
    } else libHits = [];
    // a reading table with a lamp
    pcyl(W, 2.05, 5.95, 0, 0.05, 0.55, M('deskLeg')); pcyl(W, 2.05, 5.95, 0.55, 0.36, 0.05, M('desk'));
    pcyl(W, 2.2, 5.85, 0.6, 0.025, 0.25, M('metal'));
    { const s = mesh(W, keep(new THREE.SphereGeometry(0.09, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), M('#ffd166', { emissive: '#ffd166', emissiveIntensity: 0.4 }), 2.2, 0.92, 5.85); s.rotation.x = Math.PI; }
    pbox(W, 1.85, 5.9, 0.6, 0.22, 0.16, 0.03, M('#8fb4ff'), 0.01);
    // pantry: a counter with a coffee machine and mugs, a fridge, a high table
    {
      const y0 = S(8.2);
      pbox(W, 0.04, y0, 0, 0.78, 2.2, 0.82, M('counter'), 0.05); pbox(W, 0.02, y0 - 0.02, 0.82, 0.84, 2.24, 0.05, M('#f9f7f3', { roughness: 0.3, clearcoat: 0.5 }), 0.02);
      pbox(W, 0.1, y0 + 0.15, 0.87, 0.48, 0.5, 0.55, M('machine'), 0.08); pbox(W, 0.5, y0 + 0.25, 1.0, 0.1, 0.3, 0.28, M('#2b303b', { roughness: 0.3 }), 0.03); pcyl(W, 0.42, y0 + 0.4, 0.87, 0.05, 0.08, M('#ffffff'));
      pcyl(W, 0.42, y0 + 1.1, 0.87, 0.055, 0.11, M('#ffffff', { roughness: 0.3, clearcoat: 0.6 })); pcyl(W, 0.5, y0 + 1.5, 0.87, 0.055, 0.11, M('#8fb4ff', { roughness: 0.3, clearcoat: 0.6 }));
      pbox(W, 0.12, y0 + 1.75, 0.87, 0.35, 0.3, 0.22, M('#e0a46d'), 0.06);
      const f = M('#f1f3f8', { roughness: 0.3, clearcoat: 0.6 }); pbox(W, 0.04, S(10.45), 0, 0.78, 0.8, 1.7, f, 0.09); pbox(W, 0.8, S(10.55), 0.95, 0.04, 0.05, 0.45, M('#b8bfcc', { metalness: 0.6, roughness: 0.3 }), 0.02);
      pcyl(W, 2.85, S(9.3), 0, 0.06, 1.0, M('deskLeg')); pcyl(W, 2.85, S(9.3), 0, 0.28, 0.03, M('deskLeg')); pcyl(W, 2.85, S(9.3), 1.0, 0.42, 0.05, M('desk'));
    }
    // lounge: a sofa, a side table
    {
      const soft = { roughness: 0.9, clearcoat: 0, sheen: 0.8, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff') };
      const so = M('sofa', soft), cu = M('cushion', soft), y0 = S(11.4);
      pbox(W, 0.8, y0 + 0.02, 0, 3.2, 1.12, 0.3, so, 0.12); pbox(W, 0.8, y0, 0.2, 3.2, 0.36, 0.78, so, 0.16); pbox(W, 0.62, y0, 0, 0.3, 1.15, 0.6, so, 0.13); pbox(W, 3.88, y0, 0, 0.3, 1.15, 0.6, so, 0.13);
      pbox(W, 0.95, y0 + 0.35, 0.28, 1.45, 0.78, 0.16, cu, 0.08); pbox(W, 2.43, y0 + 0.35, 0.28, 1.45, 0.78, 0.16, cu, 0.08);
      const pl = pbox(W, 1.0, y0 + 0.22, 0.45, 0.42, 0.16, 0.38, M('#ffd7a8', { roughness: 0.9, clearcoat: 0 }), 0.08); pl.rotation.z = 0.12;
      pcyl(W, 4.7, S(12.3), 0, 0.3, 0.42, M('desk')); pcyl(W, 4.62, S(12.25), 0.42, 0.05, 0.1, M('#ffffff'));
    }
    // the middle: bean bags, a water cooler, plants
    BEAN().forEach(([x, y], i) => { const c = ['#ffd7a8', '#cfe0ff', '#cdeedd'][i]; const m = mesh(W, sphG(0.42), M(c, { roughness: 0.95, clearcoat: 0, sheen: 0.7, sheenRoughness: 0.7, sheenColor: new THREE.Color('#ffffff') }), x, 0.26, y); m.scale.set(1, 0.6, 1); const tp = mesh(W, sphG(0.28), m.material, x - 0.06, 0.48, y - 0.06); tp.scale.set(1, 0.55, 1); });
    {
      const y = S(9.0);
      pbox(W, 10.38, y - 0.22, 0, 0.44, 0.44, 0.95, M('#f1f3f8', { roughness: 0.35, clearcoat: 0.5 }), 0.08);
      const b = mesh(W, cylG(0.17, 0.17, 0.42), keep(new THREE.MeshPhysicalMaterial({ color: '#9fd0ff', roughness: 0.05, transparent: true, opacity: 0.65, clearcoat: 1 })), 10.6, 1.17, y); b.userData.noAO = 1;
      pcyl(W, 10.6, y, 1.38, 0.05, 0.04, M('#9fd0ff'));
    }
    const plant = (x, y, s = 1) => {
      pcyl(W, x, y, 0, 0.2 * s, 0.38 * s, M('pot', { roughness: 0.7 })); pcyl(W, x, y, 0.38 * s, 0.19 * s, 0.02, M('#6b4f3a'));
      seed = Math.floor(x * 13 + y * 7) || 1; const lf = [M('leaf', { roughness: 0.7 }), M('leafD', { roughness: 0.7 })];
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + rnd(), r = 0.12 * s + rnd() * 0.1 * s, l = mesh(W, sphG(+(0.15 * s).toFixed(3)), lf[i % 2], x + Math.cos(a) * r, 0.55 * s + rnd() * 0.35 * s, y + Math.sin(a) * r); l.scale.set(1, 0.85, 1); }
      mesh(W, sphG(+(0.18 * s).toFixed(3)), lf[0], x, 0.95 * s, y);
    };
    plant(0.45, 6.75, 1.1); plant(17.55, 0.45, 1); plant(5.6, S(12.5), 1); plant(11.9, S(12.3), 1.2); plant(2.95, 0.45, 0.9); plant(15.25, 0.45, 0.9); plant(6.2, S(7.6), 0.8); plant(12.2, S(7.6), 0.8);
    // meeting room: glass on a frame, a door gap
    const glassMat = keep(new THREE.MeshPhysicalMaterial({ color: C('glass'), roughness: 0.08, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); themed.push([glassMat, 'glass']);
    const rail = M('frame', { roughness: 0.4, clearcoat: 0.4 });
    const glassY = (y, x1, x2, h) => { const g = mesh(W, keep(new THREE.PlaneGeometry(x2 - x1, h)), glassMat, (x1 + x2) / 2, h / 2, y, { cast: false, recv: false }); g.userData.noAO = 1; pbox(W, x1, y - 0.03, h - 0.02, x2 - x1, 0.06, 0.06, rail, 0.025); pbox(W, x1, y - 0.03, 0, x2 - x1, 0.06, 0.05, rail, 0.02); [x1, x2].forEach((x) => pbox(W, x - 0.03, y - 0.03, 0, 0.06, 0.06, h, rail, 0.02)); };
    const glassX = (x, y1, y2, h) => { const g = mesh(W, keep(new THREE.PlaneGeometry(y2 - y1, h)), glassMat, x, h / 2, (y1 + y2) / 2, { cast: false, recv: false }); g.rotation.y = Math.PI / 2; g.userData.noAO = 1; pbox(W, x - 0.03, y1, h - 0.02, 0.06, y2 - y1, 0.06, rail, 0.025); pbox(W, x - 0.03, y1, 0, 0.06, y2 - y1, 0.05, rail, 0.02); [y1, y2].forEach((y) => pbox(W, x - 0.03, y - 0.03, 0, 0.06, 0.06, h, rail, 0.02)); };
    glassY(S(8.6), 12.6, 14.3, 1.9); glassY(S(8.6), 15.2, 18, 1.9); glassX(12.6, S(8.6), GY, 1.9);
    const MC = [15.4, S(10.9)];
    pcyl(W, MC[0], MC[1], 0, 0.5, 0.04, M('deskLeg')); pcyl(W, MC[0], MC[1], 0, 0.12, DESK_H, M('deskLeg')); pcyl(W, MC[0], MC[1], DESK_H - 0.05, 1.05, 0.06, M('desk', { roughness: 0.35, clearcoat: 0.5 }));
    pcyl(W, 15.0, S(10.6), DESK_H, 0.05, 0.1, M('#c7a8ff')); pbox(W, 15.5, S(11.0), DESK_H, 0.42, 0.3, 0.02, M('#ffffff'), 0.008);
    [[14.3, 10.0], [16.4, 9.7], [14.1, 11.6], [15.9, 12.25], [17.1, 11.2]].forEach(([x, y]) => chair(W, x, S(y), [MC[0] - x, MC[1] - S(y)], C('chair')));
    // the lead's corner: low glass, a door gap on the left
    glassX(15.6, 0, 5.2, 0.95); glassY(5.2, 16.5, 18, 0.95);
    desk(W, LEAD, -1, () => [...agents.values()].find((x) => x.leader)); chair(W, LEAD.seat[0], LEAD.seat[1], [1, 0], PALETTE[6][0]).userData.leadChair = 1;
    // the assistant's small desk at the way in
    { const d = recDesk(); desk(W, d, -2, () => agents.get(SEC)); chair(W, d.seat[0], d.seat[1], [1, 0], PALETTE[5][0]); pbox(W, d.top.x + d.top.w, d.top.y - 0.02, 0, 0.1, d.top.d + 0.04, 0.98, M('desk', { roughness: 0.45, clearcoat: 0.35 }), 0.03); }
    // the way out to the building: a door frame on the east side, its door open inward, an exit sign over it, a mat
    if (api.leave) {
      const z1 = S(7.4), z2 = S(8.35), H = 2.15, x = GX - 0.16;
      const fm = keep(new THREE.MeshPhysicalMaterial({ color: '#8a6a4f', roughness: 0.55, clearcoat: 0.3 })), lm = keep(new THREE.MeshPhysicalMaterial({ color: '#c99d74', roughness: 0.5, clearcoat: 0.35 }));
      exitMats = [fm, lm]; exitHits = [];
      const hit = (m) => { m.userData.exit = 1; exitHits.push(m); return m; };
      hit(pbox(W, x, z1 - 0.1, 0, 0.16, 0.1, H, fm, 0.02)); hit(pbox(W, x, z2, 0, 0.16, 0.1, H, fm, 0.02)); hit(pbox(W, x, z1 - 0.1, H, 0.16, z2 - z1 + 0.2, 0.14, fm, 0.03));
      const leaf = new THREE.Group(); leaf.position.set(GX - 0.08, 0, z2); leaf.rotation.y = 1.15; W.add(leaf);
      hit(mesh(leaf, rbox(0.05, H - 0.04, z2 - z1, 0.015), lm, 0, (H - 0.04) / 2, -(z2 - z1) / 2));
      mesh(leaf, sphG(0.035), M('#e8d9a8', { metalness: 0.7, roughness: 0.3 }), -0.05, 1.0, -(z2 - z1) + 0.1);
      const signTex = keep(tex(256, 96, (g, w, h) => { g.fillStyle = '#1f9d55'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `900 ${h * 0.5}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT', w / 2 + 14, h / 2 + 2); g.beginPath(); g.moveTo(26, h / 2); g.lineTo(52, h / 2 - 18); g.lineTo(52, h / 2 + 18); g.closePath(); g.fill(); }));
      const signMat = keep(new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })), side = M('#e9ecef');
      const sign = mesh(W, keep(new THREE.BoxGeometry(0.1, 0.24, 0.64)), [signMat, signMat, side, side, side, side], GX - 0.08, H + 0.32, (z1 + z2) / 2, { cast: false }); sign.userData.noAO = 1; hit(sign);
      pbox(W, GX - 0.95, z1 + 0.05, 0, 0.8, z2 - z1 - 0.1, 0.02, M('#6b5a4e', { roughness: 0.95, clearcoat: 0 }), 0.01, { cast: false });
      staticChip('wallbtn', [GX - 0.08, H + 0.5, (z1 + z2) / 2], 'bottom', 4, () => api.leave(), '🚪 ' + t('officeExit')).el.title = t('officeExitTip');
    } else { exitMats = []; exitHits = []; }
    // desks; the first free one is the "new seat"
    L.desks.forEach((_, i) => { const d = deskOf(i); desk(W, d, i, () => [...agents.values()].find((x) => !x.leader && !x.sec && x.desk === i)); d.chair = chair(W, d.seat[0], d.seat[1], [1, 0], C('chair')); chairsOf.push({ c: d.chair, find: () => [...agents.values()].find((x) => !x.leader && !x.sec && x.desk === i) }); });
    // labels
    L.desks.forEach((_, i) => { const d = deskOf(i); plateOf.set(i, staticChip('plate', [d.top.x + d.top.w / 2 - 0.1, 0, d.top.y + d.top.d + 0.12], 'top', 3, () => plateClick(i))); });
    plateOf.set('lead', staticChip('plate', [LEAD.top.x + LEAD.top.w / 2, 0, LEAD.top.y + LEAD.top.d + 0.12], 'top', 3, () => plateClick('lead')));
    [[1.7, 6.55, 'officeLib'], [2.9, S(7.95), 'officePantry'], [2.5, S(12.8), 'officeLounge'], [16.6, S(12.75), 'officeMeet'], [16.9, 4.85, 'officeLead'], [9.1, S(11.75), 'officeBreak'], [16.9, S(7.15), 'officeReception']].forEach(([x, y, k]) => staticChip('zone', [x, 0, y], 'center-hide', 5, null, t(k)));
    staticChip('wallbtn', [4.95, 2.52, 0.05], 'bottom', 4, () => api.board(), t('officeBoard'));
    staticChip('wallbtn', [8.7, 2.62, 0.05], 'bottom', 4, () => api.browsers(), '🌐 ' + t('officeBrowser'));
    staticChip('wallbtn', [0.05, 2.58, S(7.8)], 'bottom', 4, () => api.artifacts(), t('officeArtifacts'));
    decorate();
    fitCamera(); wxField(); dirtyPlates = true;
  }
  // a desk: a top on two clay panels, a screen turned to the seat, a keyboard, a mug or a little plant; find: who works at it
  function desk(W, d, i, find) {
    const n0 = W.children.length;
    const { x, y, w, d: dd } = d.top, leg = M('deskLeg'), top = M('desk', { roughness: 0.45, clearcoat: 0.35 });
    pbox(W, x + 0.04, y + 0.05, 0, 0.07, dd - 0.1, DESK_H - 0.04, leg, 0.03); pbox(W, x + w - 0.11, y + 0.05, 0, 0.07, dd - 0.1, DESK_H - 0.04, leg, 0.03); pbox(W, x + 0.06, y + 0.08, 0.25, w - 0.12, 0.04, 0.25, leg, 0.015);
    pbox(W, x, y, DESK_H - 0.05, w, dd, 0.06, top, 0.025);
    const g = new THREE.Group(), sw = i < 0 ? 0.62 : 0.52, sh = i < 0 ? 0.36 : 0.32; g.position.set(d.mon[0], DESK_H + 0.01, d.mon[1]);
    g.rotation.y = Math.atan2(d.seat[0] - d.mon[0], d.seat[1] - d.mon[1]);
    const metal = M('metal', { roughness: 0.35, clearcoat: 0.5 });
    mesh(g, cylG(0.1, 0.11, 0.02), metal, 0, 0.01, -0.02); mesh(g, rbox(0.05, 0.22, 0.035, 0.015), metal, 0, 0.12, -0.05);
    mesh(g, rbox(sw, sh, 0.04, 0.02), metal, 0, 0.13 + sh / 2, -0.02);
    const scrMat = new THREE.MeshBasicMaterial({ color: '#1f232c', toneMapped: false }); trash.push(scrMat);
    const scr = mesh(g, new THREE.PlaneGeometry(sw - 0.04, sh - 0.04), scrMat, 0, 0.13 + sh / 2, 0.001, { cast: false }); scr.userData.noAO = 1; trash.push(scr.geometry);
    const ledMat = new THREE.MeshBasicMaterial({ color: '#59606e', toneMapped: false }); trash.push(ledMat);
    mesh(g, sphG(0.016), ledMat, sw / 2 - 0.06, 0.17, -0.042, { cast: false });
    W.add(g);
    // the screen's light on the desk top, the colour of what it is doing
    const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: '#3a63d8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); trash.push(glowMat);
    const glow = mesh(W, rbox(0.95, 0.001, 0.8, 0.0005), glowMat, (d.mon[0] + d.seat[0]) / 2 + 0.08, DESK_H + 0.012, d.mon[1], { cast: false, recv: false }); glow.userData.noAO = 1;
    pbox(W, x + 0.12, d.seat[1] - 0.2, DESK_H + 0.01, 0.14, 0.4, 0.02, M('#f7f7f9', { roughness: 0.4 }), 0.008);
    mesh(W, rbox(0.06, 0.025, 0.09, 0.012), M('#f7f7f9', { roughness: 0.4 }), x + 0.2, DESK_H + 0.02, d.seat[1] + 0.32);
    const mugMat = new THREE.MeshPhysicalMaterial({ color: '#e6e2da', roughness: 0.3, clearcoat: 0.6 }); trash.push(mugMat);
    if (i < 0 || i % 2 === 0) pcyl(W, x + w - 0.18, y + 0.18, DESK_H + 0.01, 0.05, 0.1, mugMat);
    else { pcyl(W, x + w - 0.18, y + 0.18, DESK_H + 0.01, 0.06, 0.09, M('pot')); const l = mesh(W, sphG(0.09), M('leaf'), x + w - 0.18, DESK_H + 0.17, y + 0.18); l.scale.set(1, 1.2, 1); }
    if (i < 0) pbox(W, x + 0.5, y + 1.1, DESK_H + 0.01, 0.3, 0.22, 0.03, M('#ffd166'), 0.01);
    const sc = { i, find, scrMat, glowMat, ledMat, mugMat, parts: W.children.slice(n0).filter((o) => o !== glow) };   // parts: what the pointer outlines
    for (const o of sc.parts) o.traverse((c) => { c.userData.desk = sc; });
    deskScreens.push(sc);
  }
  // a chair: seat, back, a stem on a star of wheels; front faces dir
  function chair(W, x, y, dir, col) {
    const g = new THREE.Group(); g.position.set(x, 0, y); g.rotation.y = Math.atan2(dir[0], dir[1]);
    const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.75, clearcoat: 0.1, sheen: 0.4, sheenRoughness: 0.7, sheenColor: new THREE.Color('#ffffff') }); trash.push(m);
    const metal = M('metal', { roughness: 0.35, clearcoat: 0.5 });
    mesh(g, rbox(0.46, 0.08, 0.44, 0.035), m, 0, SEAT_H - 0.04, 0.02);
    mesh(g, rbox(0.44, 0.4, 0.07, 0.03), m, 0, SEAT_H + 0.24, -0.22); mesh(g, rbox(0.05, 0.2, 0.04, 0.015), metal, 0, SEAT_H + 0.03, -0.22);
    mesh(g, cylG(0.025, 0.025, SEAT_H - 0.1), metal, 0, (SEAT_H - 0.1) / 2 + 0.04, 0);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, s = mesh(g, rbox(0.2, 0.025, 0.035, 0.01), metal, Math.cos(a) * 0.1, 0.045, Math.sin(a) * 0.1); s.rotation.y = -a; mesh(g, sphG(0.022), metal, Math.cos(a) * 0.2, 0.022, Math.sin(a) * 0.2); }
    g.userData.mat = m;
    W.add(g); return g;
  }

  /* ── robots in clay ── */
  function faceTex(kind) {
    return tex(288, 156, (g) => {
      g.setTransform(8, 0, 0, 8, -14 * 8, -19 * 8);
      const eye = '#aef3ff'; g.lineCap = 'round'; g.lineJoin = 'round';
      const stroke = (d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); };
      const ell = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
      if (kind !== 'resting') { g.globalAlpha = 0.5; ell(18.6, 34.5, 2.3, 2.3, '#ff8fa8'); ell(45.4, 34.5, 2.3, 2.3, '#ff8fa8'); g.globalAlpha = 1; }
      if (kind === 'waiting') { stroke('M22 28 Q25 30.5 28 28', eye, 2.2); stroke('M36 28 Q39 30.5 42 28', eye, 2.2); ell(32, 34, 1.5, 1.5, eye); }
      else if (kind === 'asking') { ell(25, 27.5, 3.5, 4.6, eye); ell(39, 27.5, 3.5, 4.6, eye); ell(26.3, 25.6, 1.3, 1.3, '#fff'); ell(40.3, 25.6, 1.3, 1.3, '#fff'); g.strokeStyle = eye; g.lineWidth = 1.6; g.beginPath(); g.arc(32, 34.3, 1.9, 0, 7); g.stroke(); }
      else if (kind === 'resting') { stroke('M22 28 L28 28', '#7b8594', 2.2); stroke('M36 28 L42 28', '#7b8594', 2.2); stroke('M30 34 L34 34', '#7b8594', 1.6); }
      else if (kind === 'blink') { stroke('M22 28 L28 28', eye, 2); stroke('M36 28 L42 28', eye, 2); stroke('M28.5 33 Q32 36.2 35.5 33', eye, 1.8); }
      else { ell(25, 27.5, 3.1, 3.9, eye); ell(39, 27.5, 3.1, 3.9, eye); ell(26.2, 26, 1.1, 1.1, '#fff'); ell(40.2, 26, 1.1, 1.1, '#fff'); stroke('M28.5 33 Q32 36.2 35.5 33', eye, 1.8); }
    });
  }
  const FACES = Object.fromEntries(['working', 'blink', 'waiting', 'asking', 'resting'].map((k) => [k, faceTex(k)]));
  // the dot view's faces: 13×7 squares on the glowing screen of the new icon (purple, orange, cyan), white pill eyes
  function dotFace(kind) {
    const c = document.createElement('canvas'); c.width = 13; c.height = 7; const g = c.getContext('2d');
    const off = kind === 'resting';
    for (let j = 0; j < 7; j++) for (let i = 0; i < 13; i++) {
      const dp = Math.hypot(i - 1, j - 0.3), dr = Math.hypot(i - 11.6, j - 0.5), dc = Math.hypot((i - 6) * 0.55, j - 6.6);
      g.fillStyle = off ? (dp < 2.5 ? '#2b2547' : '#1c1830') : dp < 1 ? '#7c55e6' : dp < 2.5 ? '#3a2a7e' : dr < 0.9 ? '#d9813f' : dr < 2.2 ? '#5e3448' : dc < 1 ? '#1fb6d4' : dc < 2.1 ? '#173f63' : '#221a48';
      g.fillRect(i, j, 1, 1);
    }
    const px = (i, j, col = '#ffffff') => { g.fillStyle = col; g.fillRect(i, j, 1, 1); };
    for (const e of [3, 8]) {
      if (kind === 'working') { for (let j = 1; j <= 3; j++) { px(e, j); px(e + 1, j); } px(e + 1, 3, '#c9f5ff'); }
      else if (kind === 'asking') { for (let j = 0; j <= 3; j++) { px(e, j); px(e + 1, j); } px(e + 1, 0, '#c9f5ff'); }
      else if (kind === 'waiting') { px(e, 3); px(e + 1, 3); px(e - 1, 2, '#9aa3c4'); }
      else if (kind === 'resting') { px(e, 3, '#5d6377'); px(e + 1, 3, '#5d6377'); }
      else { px(e, 3); px(e + 1, 3); }   // blink
    }
    if (kind === 'asking') { px(6, 5); px(6, 6); px(5, 5); px(7, 5); }
    else if (kind === 'resting' || kind === 'waiting') px(6, 5, kind === 'resting' ? '#5d6377' : '#ffffff');
    else { px(5, 5); px(7, 5); px(6, 6); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t;
  }
  const DOT_FACES = Object.fromEntries(Object.keys(FACES).map((k) => [k, dotFace(k)]));
  const faceOf = (k) => (PX ? DOT_FACES : FACES)[k];
  const zTex = tex(64, 64, (g) => { g.font = `900 52px ${FONT}`; g.fillStyle = '#6c7486'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('z', 32, 34); });
  const alertTex = tex(64, 64, (g) => { g.fillStyle = '#e0a91e'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#fff'; g.font = `900 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 32, 35); });
  const screenDark = new THREE.MeshPhysicalMaterial({ color: '#1d2230', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 });
  const GREY = new THREE.Color('#a9adb6');
  const people = new THREE.Group(); scene.add(people);
  function makeRobot(id, look) {
    const [bodyC, darkC] = PALETTE[look.c] || PALETTE[0];
    const own = [];
    const mine = (m) => { own.push(m); return m; };
    const mb = mine(new THREE.MeshPhysicalMaterial({ color: bodyC, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.35, sheen: 0.25, sheenColor: new THREE.Color('#ffffff') }));
    const md = mine(new THREE.MeshPhysicalMaterial({ color: darkC, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.35 }));
    const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
    mesh(rig, rbox(0.38, 0.24, 0.3, 0.09), md, 0, 0.12, 0);
    mesh(rig, rbox(0.19, 0.1, 0.03, 0.025), screenDark, 0, 0.125, 0.145);
    mesh(rig, sphG(0.022), mine(new THREE.MeshBasicMaterial({ color: '#aef3ff', toneMapped: false })), 0, 0.125, 0.163, { cast: false });
    const head = new THREE.Group(); head.position.y = 0.234; rig.add(head);
    mesh(head, rbox(0.75, 0.5, 0.56, 0.17), mb, 0, 0.25, 0);
    mesh(head, rbox(0.58, 0.33, 0.05, 0.11), screenDark, 0, 0.24, 0.265);
    const faceMat = mine(new THREE.MeshBasicMaterial({ map: faceOf('working'), transparent: true, toneMapped: false }));
    const faceGeo = new THREE.PlaneGeometry(0.54, 0.2925); own.push(faceGeo);
    mesh(head, faceGeo, faceMat, 0, 0.24, 0.292, { cast: false, recv: false }).userData.noAO = 1;
    // the back: a panel with vents
    mesh(head, rbox(0.42, 0.28, 0.03, 0.08), md, -0.03, 0.25, -0.278);
    for (let k = 0; k < 3; k++) mesh(head, rbox(k === 2 ? 0.18 : 0.26, 0.022, 0.02, 0.01), mb, -0.03 - (k === 2 ? 0.04 : 0), 0.33 - k * 0.065, -0.295);
    if (look.acc === 'phones') {
      const pm = mine(new THREE.MeshPhysicalMaterial({ color: '#3b4252', roughness: 0.4, clearcoat: 0.5 }));
      [-1, 1].forEach((s) => mesh(head, rbox(0.12, 0.26, 0.22, 0.05), pm, s * 0.415, 0.24, 0));
      const tg = new THREE.TorusGeometry(0.42, 0.035, 12, 32, Math.PI); own.push(tg); mesh(head, tg, pm, 0, 0.24, 0);
    } else [-1, 1].forEach((s) => mesh(head, rbox(0.08, 0.18, 0.16, 0.035), md, s * 0.4, 0.24, 0));
    const top = new THREE.Group(); top.position.y = 0.5; head.add(top);
    const bulbM = (c) => mine(new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.3, clearcoat: 0.8 }));
    const stem = (x, tilt, len = 0.1) => { const s = mesh(top, cylG(0.016, 0.016, len, 10), md, x, len / 2, 0); s.rotation.z = tilt; return [x - Math.sin(tilt) * len, Math.cos(tilt) * len]; };
    const bulbs = [];
    switch (look.acc) {
      case 'twin': [-1, 1].forEach((s) => { const [bx, by] = stem(s * 0.1, -s * 0.5, 0.12); bulbs.push(mesh(top, sphG(0.045), bulbM('#ff7a8a'), bx, by, 0)); }); break;
      case 'sprout': { stem(0, 0, 0.09); const lm = mine(new THREE.MeshPhysicalMaterial({ color: '#5cc27f', roughness: 0.5, clearcoat: 0.4 })); [-1, 1].forEach((s) => { const l = mesh(top, sphG(0.07), lm, s * 0.06, 0.11, 0); l.scale.set(1, 0.32, 0.6); l.rotation.z = s * 0.5; }); break; }
      case 'bolt': {
        const sh = new THREE.Shape(); [[0, 0], [-0.04, 0.05], [0.02, 0.06], [-0.03, 0.12], [0, 0.12], [0.05, 0.05], [-0.01, 0.045], [0.03, 0]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
        const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }); own.push(eg);
        mesh(top, eg, md, 0, 0, -0.015); bulbs.push(mesh(top, sphG(0.035), bulbM('#ffe066'), -0.02, 0.15, 0)); break;
      }
      case 'crown': {
        const gold = mine(new THREE.MeshPhysicalMaterial({ color: '#ffcf3f', metalness: 0.6, roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide }));
        const cg = new THREE.CylinderGeometry(0.19, 0.19, 0.09, 32, 1, true), co = new THREE.ConeGeometry(0.04, 0.09, 10); own.push(cg, co);
        mesh(top, cg, gold, 0, 0.03, 0);
        for (let k = 0; k < 5; k++) { const an = k / 5 * Math.PI * 2; mesh(top, co, gold, Math.sin(an) * 0.19, 0.115, Math.cos(an) * 0.19); }
        bulbs.push(mesh(top, sphG(0.03), bulbM('#ff6b81'), 0, 0.04, 0.195)); break;
      }
      default: { const [bx, by] = stem(0, 0, 0.1); bulbs.push(mesh(top, sphG(0.047), bulbM('#ff7a8a'), bx, by, 0)); }
    }
    const capG = new THREE.CapsuleGeometry(0.042, 0.09, 6, 12); own.push(capG);
    const arm = (s) => { const p = new THREE.Group(); p.position.set(s * 0.235, 0.2, 0); rig.add(p); mesh(p, capG, mb, 0, -0.07, 0); return p; };
    const armL = arm(1), armR = arm(-1);
    const book = new THREE.Group(); book.position.set(0, 0.25, 0.3); book.rotation.x = -0.9; rig.add(book);
    mesh(book, rbox(0.26, 0.02, 0.18, 0.008), mine(new THREE.MeshPhysicalMaterial({ color: '#3a63d8', roughness: 0.5, clearcoat: 0.4 })), 0, 0, 0);
    mesh(book, rbox(0.24, 0.012, 0.16, 0.004), mine(new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.8 })), 0, 0.015, 0);
    const page = new THREE.Group(); page.position.set(0, 0.022, 0); book.add(page);
    const pg = new THREE.PlaneGeometry(0.11, 0.155); own.push(pg);
    mesh(page, pg, mine(new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide })), 0.058, 0, 0, { cast: false }).rotation.x = -Math.PI / 2;
    const mug = new THREE.Group(); mug.position.set(0, -0.14, 0.03); armR.add(mug);
    const white = mine(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.25, clearcoat: 0.8 }));
    mesh(mug, cylG(0.045, 0.04, 0.09), white, 0, 0, 0); mesh(mug, cylG(0.038, 0.038, 0.005), mine(new THREE.MeshStandardMaterial({ color: '#7a4a2a' })), 0, 0.043, 0);
    const hg = new THREE.TorusGeometry(0.025, 0.008, 8, 16); own.push(hg); mesh(mug, hg, white, 0.05, 0, 0);
    const zs = [0, 1].map(() => { const s = new THREE.Sprite(mine(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false }))); s.scale.setScalar(0.2); root.add(s); return s; });
    const alert = new THREE.Sprite(mine(new THREE.SpriteMaterial({ map: alertTex, transparent: true, depthTest: false }))); alert.scale.setScalar(0.24); alert.renderOrder = 5; root.add(alert);
    root.traverse((c) => { c.userData.agent = id; });
    people.add(root);
    const r = { root, rig, head, top, armL, armR, faceMat, book, page, mug, zs, alert, mb, md, bulbs, base: [new THREE.Color(bodyC), new THREE.Color(darkC)], dispose() { robots.delete(r); people.remove(root); for (const x of own) x.dispose(); } };
    robots.add(r); dress(r);
    return r;
  }
  /* ── the decorations: a season's look over the office (the 🎨 button), kept in the browser — a tree with presents
     and lights, garlands along the top of the walls, hats on the robots; drawn over the room as it is, nothing moves ── */
  const robots = new Set();
  let decoKind = (() => { try { const v = localStorage.getItem('office.deco'); return DECOS[v] ? v : 'none'; } catch (e) { return 'none'; } })();
  let decoG = null, decoTrash = [], decoTw = [], decoAnim = [], decoShared = new Map();
  const geo = (k, f) => { if (!gcache.has(k)) gcache.set(k, f()); return gcache.get(k); };
  const glowM = (c, k = 0.9) => M(c, { emissive: c, emissiveIntensity: k, roughness: 0.3, clearcoat: 0.8 });
  function decoClear() {
    if (decoG) decoG.removeFromParent();
    for (const x of decoTrash) x.dispose(); decoTrash = []; decoTw = []; decoAnim = []; decoShared = new Map(); decoG = null;
  }
  // many of one small thing at once (leaves, bulbs, petals): one draw for all
  function many(P, g, mat, pts, s = 1, turn = 0) {
    const im = new THREE.InstancedMesh(g, mat, pts.length), o = new THREE.Object3D();
    pts.forEach(([x, h, y], i) => { o.position.set(x, h, y); o.rotation.set(0, turn, 0); o.scale.setScalar(pts[i][3] || s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = false; im.receiveShadow = true; P.add(im); decoTrash.push({ dispose: () => im.dispose() }); return im;
  }
  /* the evening's light: each bulb's glow on the wall behind it, a soft wash down the wall under a garland, a pool of
     light on the floor, a real light at the tree or the pumpkins — all at nothing by day and full at night (decoStep) */
  const additive = (c, map = glowTex) => { const m = new THREE.MeshBasicMaterial({ map, color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); decoTrash.push(m); return m; };
  let washTex = null;
  function pool(P, x, y, r, c, base, flick) {
    const m = additive(c), p = mesh(P, geo('pool', () => new THREE.CircleGeometry(1, 40)), m, x, 0.05, y, { cast: false, recv: false });
    p.rotation.x = -Math.PI / 2; p.scale.setScalar(r); p.userData.noAO = 1; decoTw.push({ kind: 'pool', m, base, flick, ph: x * 3.1 + y }); return p;
  }
  function lamp(P, x, h, y, c, base, flick) {
    const l = new THREE.PointLight(c, 0, 6.5, 1.25); l.position.set(x, h, y); P.add(l); decoTw.push({ kind: 'light', l, base, flick, ph: x + y * 2.3 }); return l;
  }
  // a garland swagged along the top of a wall, from a to b (floor points), leaves and bulbs in turn
  function garland(P, a, b, d) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, swag = Math.max(1, Math.round(len / 1.3));
    const top = WALL_H - 0.12, sag = 0.13, leaves = [], bulbs = d.bulbs.map(() => []);
    seed = Math.round(len * 31) || 3;
    for (let u = 0.05; u < len - 0.05; u += 0.045) {
      const f = (u / len) * swag % 1, z = top - sag * Math.sin(Math.PI * f), x = a[0] + ux * u + d.n[0] * 0.07, y = a[1] + uy * u + d.n[1] * 0.07;
      leaves.push([x + (rnd() - 0.5) * 0.04, z + (rnd() - 0.5) * 0.05, y + (rnd() - 0.5) * 0.04, 0.8 + rnd() * 0.5]);
    }
    let k = 0; for (let u = 0.2; u < len - 0.1; u += 0.24, k++) {
      const f = (u / len) * swag % 1, z = top - sag * Math.sin(Math.PI * f) - 0.05;
      bulbs[k % bulbs.length].push([a[0] + ux * u + d.n[0] * 0.11, z, a[1] + uy * u + d.n[1] * 0.11]);
    }
    many(P, sphG(0.05), M(d.leaf, { roughness: 0.75 }), leaves);
    const turn = d.n[0] ? Math.PI / 2 : 0;
    d.bulbs.forEach((c, i) => {
      if (!bulbs[i].length) return;
      const m = glowM(c); many(P, sphG(0.036), m, bulbs[i]); decoTw.push({ kind: 'bulb', m, ph: i * 1.7, tw: d.twinkle });
      // its glow on the wall, just behind it
      const hm = additive(c), im = many(P, geo('halo', () => new THREE.PlaneGeometry(0.62, 0.62)), hm, bulbs[i].map(([x, z, y]) => [x - d.n[0] * 0.09, z - 0.03, y - d.n[1] * 0.09]), 1, turn);
      im.userData.noAO = 1; im.receiveShadow = false; decoTw.push({ kind: 'halo', m: hm, ph: i * 1.7, tw: d.twinkle });
    });
    // and the wash of their light down the wall
    washTex ||= tex(4, 128, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.12, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
    const wm = additive(d.wash, washTex), wp = mesh(P, geo('wash' + len.toFixed(2), () => new THREE.PlaneGeometry(len, 1.25)), wm, a[0] + ux * len / 2 + d.n[0] * 0.012, top - 0.55, a[1] + uy * len / 2 + d.n[1] * 0.012, { cast: false, recv: false });
    wp.rotation.y = turn; wp.userData.noAO = 1; decoTw.push({ kind: 'pool', m: wm, base: 0.22 });
  }
  const starG = () => geo('star', () => { const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.07 : 0.16, a = k / 10 * Math.PI * 2 + Math.PI / 2; (k ? sh.lineTo : sh.moveTo).call(sh, Math.cos(a) * r, Math.sin(a) * r); } const q = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); q.translate(0, 0, -0.02); return q; });
  function xmasTree(P, x, y, s) {
    const g = new THREE.Group(); g.position.set(x, 0, y); g.scale.setScalar(s); P.add(g);
    mesh(g, cylG(0.72, 0.72, 0.02, 40), M('#f4f6fb', { roughness: 0.9, clearcoat: 0 }), 0, 0.01, 0, { cast: false });
    mesh(g, cylG(0.09, 0.11, 0.35, 14), M('#7a5236', { roughness: 0.8 }), 0, 0.17, 0);
    const tiers = [[0.78, 0.75, 0.3], [0.62, 0.66, 0.72], [0.46, 0.58, 1.1], [0.3, 0.5, 1.45]];
    tiers.forEach(([R, H, yb], i) => mesh(g, geo('cone' + R + H, () => new THREE.ConeGeometry(R, H, 30)), M(i % 2 ? '#2f8f5b' : '#247a4b', { roughness: 0.75, clearcoat: 0.1 }), 0, yb + H / 2, 0));
    // baubles on the tiers, the lights in a spiral round the whole tree
    seed = 17; const BAUB = ['#e63946', '#ffcf3f', '#4d8bff', '#e8ecf4'];
    const baubles = BAUB.map(() => []);
    tiers.forEach(([R, H, yb]) => { for (let k = 0; k < 7; k++) { const a = rnd() * Math.PI * 2, f = 0.12 + rnd() * 0.45, r = R * (1 - f) + 0.035; baubles[k % 4].push([Math.cos(a) * r, yb + f * H, Math.sin(a) * r]); } });
    BAUB.forEach((c, i) => many(g, sphG(0.055), M(c, { metalness: i === 1 || i === 3 ? 0.6 : 0.1, roughness: 0.22, clearcoat: 1 }), baubles[i]));
    const LIGHT = ['#ffd76a', '#ff5d6c', '#7cc8ff', '#9dff9a'], lights = LIGHT.map(() => []);
    for (let k = 0; k < 64; k++) { const u = k / 64, h = 0.36 + u * 1.55, r = 0.8 * (1 - u) * 0.98 + 0.03, a = u * Math.PI * 2 * 5.5; lights[k % 4].push([Math.cos(a) * r, h, Math.sin(a) * r]); }
    LIGHT.forEach((c, i) => { const m = glowM(c, 1.2); many(g, sphG(0.03), m, lights[i]); decoTw.push({ kind: 'bulb', m, ph: i * 1.3 + 0.5, tw: true }); });
    // its warm light round it: on the floor, in the air, on what stands near
    pool(g, 0, 0, 2.3, '#ffb35c', 0.38); lamp(g, 0, 1.15, 0.35, '#ffb35c', 3.8 * s);
    const sm = new THREE.SpriteMaterial({ map: glowTex, color: '#ffcf7a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); decoTrash.push(sm);
    const halo = new THREE.Sprite(sm); halo.position.set(0, 1.15, 0); halo.scale.setScalar(3.4); g.add(halo); decoTw.push({ kind: 'pool', m: sm, base: 0.15 });
    // the star, turned to the viewer
    const st = mesh(g, starG(), glowM('#ffd23f', 0.8), 0, 2.08, 0);
    st.rotation.y = Math.PI / 4; decoTw.push({ kind: 'star', m: st.material });
    // presents round its foot
    seed = 23; const GIFT = [['#e63946', '#ffe08a'], ['#2f8f5b', '#ffffff'], ['#4d8bff', '#ffcf3f'], ['#ffcf3f', '#e63946'], ['#c7a8ff', '#ffffff']];
    GIFT.forEach(([c, rib], i) => {
      const a = Math.PI * 0.05 + i * 0.42, r = 0.78 + (i % 2) * 0.12, w = 0.22 + rnd() * 0.12, h = 0.16 + rnd() * 0.14, px = Math.cos(a) * r, py = Math.sin(a) * r;
      const b = new THREE.Group(); b.position.set(px, 0, py); b.rotation.y = rnd() * 1.2; g.add(b);
      const box = M(c, { roughness: 0.45, clearcoat: 0.5 }), rb = M(rib, { roughness: 0.35, clearcoat: 0.6 });
      mesh(b, rbox(w, h, w, 0.02), box, 0, h / 2, 0); mesh(b, rbox(w + 0.006, h + 0.006, 0.04, 0.008), rb, 0, h / 2, 0); mesh(b, rbox(0.04, h + 0.006, w + 0.006, 0.008), rb, 0, h / 2, 0);
      [-1, 1].forEach((sd) => { const l = mesh(b, sphG(0.035), rb, sd * 0.035, h + 0.025, 0); l.scale.set(1.3, 0.7, 0.6); });
    });
    return g;
  }
  function wreath(P, x, z, y, side) {
    const g = new THREE.Group(); if (side === 'y') { g.position.set(x, z, 0.06); } else { g.position.set(0.06, z, y); g.rotation.y = Math.PI / 2; } P.add(g);
    seed = 9; const pts = []; for (let k = 0; k < 46; k++) { const a = k / 46 * Math.PI * 2; pts.push([Math.cos(a) * 0.24 + (rnd() - 0.5) * 0.03, Math.sin(a) * 0.24 + (rnd() - 0.5) * 0.03, (rnd() - 0.3) * 0.03, 0.9 + rnd() * 0.5]); }
    many(g, sphG(0.06), M('#247a4b', { roughness: 0.75 }), pts);
    many(g, sphG(0.03), M('#e63946', { roughness: 0.3, clearcoat: 1 }), [0, 1, 2, 3, 4, 5, 6].map((k) => { const a = k / 7 * Math.PI * 2 + 0.3; return [Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.06]; }));
    const bow = M('#d62839', { roughness: 0.4, clearcoat: 0.6 });
    [-1, 1].forEach((sd) => { const l = mesh(g, sphG(0.07), bow, sd * 0.07, -0.24, 0.05); l.scale.set(1.2, 0.7, 0.4); });
    mesh(g, sphG(0.035), bow, 0, -0.24, 0.07);
  }
  // a jack-o'-lantern: a ribbed pumpkin, its face lit from inside, turned to the viewer
  let pumpkinFace = null, pumpkinMat = null;
  const pumpkinG = () => geo('pumpkin', () => { const q = new THREE.SphereGeometry(0.28, 40, 24), v = q.attributes.position; for (let i = 0; i < v.count; i++) { const px = v.getX(i), pz = v.getZ(i), a = Math.atan2(pz, px), k = 1 - 0.07 * Math.pow(Math.abs(Math.cos(a * 4)), 0.6); v.setXYZ(i, px * k, v.getY(i) * 0.78, pz * k); } q.computeVertexNormals(); return q; });
  function pumpkin(P, x, y, s, light) {
    const g = new THREE.Group(); g.position.set(x, 0, y); g.scale.setScalar(s); P.add(g);
    const pg = pumpkinG();
    mesh(g, pg, M('#f28c28', { roughness: 0.55, clearcoat: 0.35 }), 0, 0.22, 0);
    const stem = mesh(g, cylG(0.025, 0.04, 0.1, 10), M('#5a7a2e', { roughness: 0.8 }), 0.01, 0.47, 0); stem.rotation.z = 0.25;
    pumpkinFace ||= tex(256, 256, (c, w, h) => {
      c.fillStyle = '#ffd35a'; c.shadowColor = '#ffb020'; c.shadowBlur = 18;
      const tri = (p) => { c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(a * w, b * h) : c.moveTo(a * w, b * h))); c.closePath(); c.fill(); };
      tri([[0.22, 0.42], [0.42, 0.42], [0.32, 0.22]]); tri([[0.58, 0.42], [0.78, 0.42], [0.68, 0.22]]); tri([[0.45, 0.55], [0.55, 0.55], [0.5, 0.47]]);
      tri([[0.18, 0.62], [0.3, 0.7], [0.38, 0.64], [0.5, 0.74], [0.62, 0.64], [0.7, 0.7], [0.82, 0.62], [0.72, 0.84], [0.28, 0.84]]);
    });
    pumpkinMat ||= new THREE.MeshStandardMaterial({ map: pumpkinFace, transparent: true, emissive: '#ffffff', emissiveMap: pumpkinFace, emissiveIntensity: 1.1, roughness: 1, depthWrite: false });
    const f = mesh(g, geo('pface', () => new THREE.PlaneGeometry(0.42, 0.42)), pumpkinMat, 0.19, 0.22, 0.19, { cast: false, recv: false });
    f.rotation.y = Math.PI / 4; f.userData.noAO = 1; if (!decoTw.some((e) => e.m === pumpkinMat)) decoTw.push({ kind: 'flame', m: pumpkinMat, ph: 0 });
    pool(P, x + 0.25 * s, y + 0.25 * s, 0.75 * s, '#ff8a2a', 0.4, true);
    if (light) lamp(P, x + 0.3 * s, 0.35 * s, y + 0.3 * s, '#ff8a2a', 2.5, true);
    return g;
  }
  function ghost(P, x, y, h, ph) {
    const g = new THREE.Group(); g.position.set(x, h, y); g.rotation.y = Math.PI / 4; g.scale.setScalar(1.45); P.add(g);
    const wm = M('#f7f8ff', { roughness: 0.5, clearcoat: 0.3, transparent: true, opacity: 0.9, emissive: '#c8d2ff', emissiveIntensity: 0.15, side: THREE.DoubleSide });
    if (!decoTw.some((e) => e.m === wm)) decoTw.push({ kind: 'ghost', m: wm });
    mesh(g, sphG(0.22), wm, 0, 0.22, 0); mesh(g, geo('ghostskirt', () => new THREE.CylinderGeometry(0.22, 0.3, 0.32, 24, 1, true)), wm, 0, 0.06, 0);
    const eye = M('#22202b', { roughness: 0.4 }); [-1, 1].forEach((sd) => { const e = mesh(g, sphG(0.035), eye, sd * 0.075, 0.27, 0.2, { cast: false }); e.scale.set(1, 1.4, 0.5); });
    const o = mesh(g, sphG(0.03), eye, 0, 0.18, 0.21, { cast: false }); o.scale.set(1, 1.3, 0.5);
    decoAnim.push((t) => { g.position.y = h + Math.sin(t * 1.4 + ph) * 0.08; g.rotation.z = Math.sin(t * 0.9 + ph) * 0.08; });
  }
  // a cherry tree in a pot, its petals drifting down round it
  function blossom(P, x, y, s, fall = true) {
    const g = new THREE.Group(); g.position.set(x, 0, y); g.scale.setScalar(s); P.add(g);
    mesh(g, cylG(0.26, 0.2, 0.4, 24), M('#e9e2d6', { roughness: 0.6 }), 0, 0.2, 0); mesh(g, cylG(0.24, 0.24, 0.02, 24), M('#6b4f3a'), 0, 0.4, 0);
    const bark = M('#7a5640', { roughness: 0.85 });
    mesh(g, cylG(0.05, 0.07, 0.8, 10), bark, 0, 0.8, 0);
    [[0.6, 0.5], [-0.5, 2.6], [0.45, 4.4]].forEach(([tilt, ay]) => { const b = mesh(g, cylG(0.025, 0.04, 0.5, 8), bark, 0, 1.25, 0); b.rotation.set(0, ay, tilt); b.position.x = -Math.sin(tilt) * 0.2 * Math.cos(ay); b.position.z = Math.sin(tilt) * 0.2 * Math.sin(ay); });
    seed = Math.round(x * 7 + y * 13) || 5; const PINK = ['#ffc2d4', '#ffd9e4', '#ff9fbf', '#fff0f4'], cl = PINK.map(() => []);
    for (let k = 0; k < 26; k++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.55; cl[k % 4].push([Math.cos(a) * r, 1.35 + (rnd() - 0.4) * 0.45 * (1 - r * 0.8), Math.sin(a) * r, 0.75 + rnd() * 0.6]); }
    PINK.forEach((c, i) => many(g, sphG(0.17), M(c, { roughness: 0.85, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') }), cl[i]));
    pool(g, 0, 0, 1.5, '#ffb8cf', 0.3);
    if (!fall) return g;
    lamp(g, 0, 1.6, 0.4, '#ffd0de', 2.2 * s);
    const N = 18, petals = Array.from({ length: N }, () => ({ a: rnd() * Math.PI * 2, r: 0.15 + rnd() * 0.75, ph: rnd(), sp: 0.12 + rnd() * 0.1, sw: rnd() * 6 }));
    const im = many(g, geo('petal', () => new THREE.CircleGeometry(0.035, 6)), M('#ffb3c8', { roughness: 0.8, side: THREE.DoubleSide }), petals.map(() => [0, 0, 0]));
    const o = new THREE.Object3D();
    decoAnim.push((t) => {
      petals.forEach((p, i) => { const k = (t * p.sp + p.ph) % 1, h = 1.3 * (1 - k); o.position.set(Math.cos(p.a + k * 1.5) * p.r + Math.sin(t + p.sw) * 0.06, Math.max(0.03, h), Math.sin(p.a + k * 1.5) * p.r); o.rotation.set(t * 2 + p.sw, t * 1.3, 0); o.scale.setScalar(h < 0.05 ? 1 - Math.min(1, (k - 0.97) * 30) : 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.instanceMatrix.needsUpdate = true;
    });
    return g;
  }
  /* the smaller lights spread through the room, not only along its walls: a candle on every desk, lanterns hung over
     the walkways, a string of bulbs along the top of the glass, a glowing ball on the floor by the bean bags */
  const sharedM = (k, f) => { if (!decoShared.has(k)) decoShared.set(k, f()); return decoShared.get(k); };
  const glowSprite = (c, base, ph, flick) => { const m = new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); decoTrash.push(m); decoTw.push({ kind: 'pool', m, base, flick, ph }); return m; };
  const VIEW = new THREE.Vector3(1, 0.92, 1).normalize();
  // soft round glows turned to the viewer, many at once
  function facing(P, pts, m, size) {
    const im = new THREE.InstancedMesh(geo('glowq', () => new THREE.PlaneGeometry(1, 1)), m, pts.length), o = new THREE.Object3D();
    pts.forEach(([x, h, y], i) => { o.position.set(x, h, y); o.lookAt(x + VIEW.x, h + VIEW.y, y + VIEW.z); o.scale.setScalar(size); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = im.receiveShadow = false; im.userData.noAO = 1; P.add(im); decoTrash.push({ dispose: () => im.dispose() }); return im;
  }
  function candle(P, x, h, y, wax, k) {
    const ph = (k % 3) * 2.1;
    mesh(P, cylG(0.03, 0.034, 0.11, 14), M(wax, { roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ffffff') }), x, h + 0.055, y, { cast: false });
    const fm = sharedM('flame' + ph, () => { const m = new THREE.MeshBasicMaterial({ color: '#ffcf70', toneMapped: false }); decoTrash.push(m); decoTw.push({ kind: 'cflame', m, c: new THREE.Color('#ffcf70'), ph }); return m; });
    const f = mesh(P, sphG(0.02), fm, x, h + 0.135, y, { cast: false, recv: false }); f.scale.set(1, 1.9, 1); f.userData.noAO = 1;
    const s = new THREE.Sprite(sharedM('cglow' + ph, () => glowSprite('#ffb35c', 0.42, ph, true))); s.position.set(x, h + 0.14, y); s.scale.setScalar(0.5); P.add(s);
    const pm = sharedM('cpool' + ph, () => { const m = additive('#ffb35c'); decoTw.push({ kind: 'pool', m, base: 0.3, flick: true, ph }); return m; });
    const p = mesh(P, geo('pool', () => new THREE.CircleGeometry(1, 40)), pm, x, h + 0.006, y, { cast: false, recv: false }); p.rotation.x = -Math.PI / 2; p.scale.setScalar(0.4); p.userData.noAO = 1;
  }
  // a lantern on a cord from above: a paper ball, a star or a pumpkin, lit from inside
  function lantern(P, x, y, h, [shape, c], k) {
    const top = WALL_H + 0.25;
    mesh(P, cylG(0.006, 0.006, top - h, 4), M('#3b3a46', { roughness: 0.6 }), x, (top + h) / 2 + 0.1, y, { cast: false });
    const ph = (k % 2) * 1.7, lm = sharedM('lan' + shape + c + ph, () => { const m = new THREE.MeshStandardMaterial({ color: shape === 'pumpkin' ? '#f28c28' : shape === 'star' ? '#ffd36b' : '#fff6ec', emissive: c, emissiveIntensity: 0.3, roughness: 0.85 }); decoTrash.push(m); decoTw.push({ kind: 'lantern', m, ph }); return m; });
    const dark = M('#3b3a46', { roughness: 0.6 });
    if (shape === 'star') { const st = mesh(P, starG(), lm, x, h, y); st.rotation.y = Math.PI / 4; st.scale.set(1.15, 1.15, 2); }
    else if (shape === 'pumpkin') { mesh(P, pumpkinG(), lm, x, h, y).scale.setScalar(0.62); mesh(P, cylG(0.02, 0.03, 0.08, 8), M('#5a7a2e', { roughness: 0.8 }), x, h + 0.16, y); }
    else { mesh(P, sphG(0.15), lm, x, h, y).scale.set(1, 1.2, 1); mesh(P, cylG(0.065, 0.065, 0.035, 14), dark, x, h + 0.18, y); mesh(P, cylG(0.065, 0.065, 0.035, 14), dark, x, h - 0.18, y); }
    const s = new THREE.Sprite(sharedM('lglow' + c, () => glowSprite(c, 0.22, 0))); s.position.set(x, h, y); s.scale.setScalar(0.95); P.add(s);
    pool(P, x, y, 1.0, c, 0.13);
  }
  // bulbs along the top rail of a run of glass, a little swag between the posts
  function strand(P, a, b, h, look) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.4) return;
    const n = Math.max(2, Math.round(len / 0.2)), swag = Math.max(1, Math.round(len / 0.9)), pts = look.bulbs.map(() => []);
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, f = (u * swag) % 1; pts[i % pts.length].push([a[0] + (b[0] - a[0]) * u, h - 0.05 - 0.07 * Math.sin(Math.PI * f), a[1] + (b[1] - a[1]) * u]); }
    look.bulbs.forEach((c, i) => {
      if (!pts[i].length) return;
      many(P, sphG(0.03), glowM(c), pts[i]);
      facing(P, pts[i], sharedM('shalo' + c + i, () => { const m = additive(c); decoTw.push({ kind: 'halo', m, ph: i * 1.7, tw: look.twinkle }); return m; }), 0.34);
    });
  }
  function orb(P, x, y, c) {
    const m = sharedM('orb' + c, () => { const q = new THREE.MeshStandardMaterial({ color: '#fffaf2', emissive: c, emissiveIntensity: 0.3, roughness: 0.4, transparent: true, opacity: 0.92 }); decoTrash.push(q); decoTw.push({ kind: 'lantern', m: q, ph: 0.6 }); return q; });
    mesh(P, sphG(0.17), m, x, 0.17, y, { cast: false });
    const s = new THREE.Sprite(sharedM('oglow' + c, () => glowSprite(c, 0.28, 0))); s.position.set(x, 0.22, y); s.scale.setScalar(1.0); P.add(s);
    pool(P, x, y, 0.85, c, 0.2);
  }
  const DECO_LOOK = {
    xmas: { leaf: '#247a4b', bulbs: ['#ffd76a', '#ff5d6c', '#7cc8ff', '#9dff9a'], twinkle: true, wash: '#ffc27a', wax: '#d62839', lan: [['star', '#ffc65c']], orb: '#ffd9a0' },
    halloween: { leaf: '#3a2848', bulbs: ['#ff8a1f', '#a45cff', '#ff8a1f', '#9dff6a'], twinkle: true, wash: '#ff8a3a', wax: '#4b2d63', lan: [['pumpkin', '#ff8a1f'], ['ball', '#a45cff']], orb: null },
    spring: { leaf: '#8fd18a', bulbs: ['#ffe2b0', '#ffc2d4', '#fff3d6'], twinkle: false, wash: '#ffd6c4', wax: '#fff3e6', lan: [['ball', '#ff9fbf'], ['ball', '#ffd9a8']], orb: '#ffc2d4' },
  };
  function decorate() {
    decoClear(); if (!world || decoKind === 'none') return;
    const P = decoG = new THREE.Group(); world.add(P);
    const look = DECO_LOOK[decoKind], wallW = B.w, wallD = B.d;
    garland(P, [0, 0], [wallW, 0], { ...look, n: [0, 1] }); garland(P, [0, 0], [0, wallD], { ...look, n: [1, 0] });
    if (MODE === 'room') for (const [x, y] of lampSpots) pool(P, x, y, 1.9, '#ffb466', 0.1);   // the corners of the room lit warm at night
    // through the room: a candle on each desk, lanterns over the walkways, bulbs on the glass, a light by the bean bags
    const room = MODE === 'room', GY = B.d;
    const desks = room ? [...L.desks.map((_, i) => deskOf(i)), LEAD, recDesk()] : [...BL.rooms.flatMap((r) => Array.from({ length: r.cols * r.rows }, (_, i) => bdeskOf(r, i))), BL.rec];
    desks.forEach((d, k) => candle(P, d.top.x + d.top.w - 0.2, DESK_H + 0.01, d.top.y + d.top.d - 0.2, look.wax, k));
    const hung = room ? [[3.0, S(6.7), 2.2], [5.6, S(6.7), 2.3], [8.2, S(6.7), 2.2], [10.6, S(6.7), 2.3], [15.4, S(10.9), 2.05], [2.4, S(12.0), 2.2]]
      : ((n) => [...Array.from({ length: n }, (_, i) => [0.6 + (i + 0.5) * (BL.XE - 0.6) / n, BL.CY, 2.25 - (i % 2) * 0.12]), [BL.XE + 2.6, BL.CY + 1.7, 2.2]])(Math.max(1, Math.round((BL.XE - 0.6) / 2.2)));
    hung.forEach(([x, y, h], k) => lantern(P, x, y, h, look.lan[k % look.lan.length], k));
    const glass = room ? [[[12.6, S(8.6)], [14.3, S(8.6)], 1.9], [[15.2, S(8.6)], [18, S(8.6)], 1.9], [[12.6, S(8.6)], [12.6, GY], 1.9], [[15.6, 0], [15.6, 5.2], 0.95], [[16.5, 5.2], [18, 5.2], 0.95]]
      : BL.rooms.flatMap((r) => { const fz = r.front === 's' ? r.z1 : r.z0; return [[[r.x0 + 0.05, fz], [r.doorX - 0.55, fz], 1.9], [[r.doorX + 0.55, fz], [r.x1 - 0.05, fz], 1.9], [[r.x1, r.z0], [r.x1, r.z1], 1.9]]; });
    glass.forEach(([a, b, h]) => strand(P, a, b, h, look));
    const lounge = room ? [[9.35, S(10.95)], [4.05, S(12.25)]] : BL.rooms.map((r) => [r.x1 - 0.3, r.beansZ + (r.front === 's' ? -0.15 : 0.15)]);
    lounge.forEach(([x, y]) => (look.orb ? orb(P, x, y, look.orb) : pumpkin(P, x - 0.1, y - 0.1, 0.6)));
    // the big piece: by the break area in the office, in the lobby in the building; a small one in every room
    const big = MODE === 'room' ? [10.1, S(11.3)] : [BL.XE + 0.55, BL.CY + 1.45], bigS = MODE === 'room' ? 1 : 0.8;
    const small = MODE === 'room' ? [[2.0, S(7.4)], [5.2, S(11.25)], [17.3, 4.6]] : BL.rooms.map((r) => [r.x0 + 0.38, r.front === 's' ? r.z1 - 0.4 : r.z0 + 0.4]);   // by each room's glass front, left of its door
    if (decoKind === 'xmas') {
      xmasTree(P, ...big, bigS);
      if (MODE === 'room') wreath(P, 0, 1.75, S(9.75), 'x'); else wreath(P, 0, 1.7, BL.CY, 'x');   // over the pantry; at the corridor's end
      if (MODE === 'bldg') small.forEach(([x, y]) => xmasTree(P, x, y, 0.4));
    } else if (decoKind === 'halloween') {
      pumpkin(P, ...big, 1.8 * bigS, true); pumpkin(P, big[0] + 0.7 * bigS, big[1] + 0.3, 1.15 * bigS); pumpkin(P, big[0] - 0.45 * bigS, big[1] + 0.6, 0.9 * bigS);
      small.forEach(([x, y]) => pumpkin(P, x, y, 1.0));
      (MODE === 'room' ? [[6.0, S(9.6), 1.7], [13.8, S(7.4), 2.0], [2.6, 3.0, 1.9]] : BL.rooms.slice(0, 4).map((r) => [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, 1.9])).forEach(([x, y, h], i) => ghost(P, x, y, h, i * 2.1));
    } else if (decoKind === 'spring') {
      blossom(P, ...big, 1.15 * bigS);
      small.forEach(([x, y]) => blossom(P, x, y, MODE === 'room' ? 0.75 : 0.45, MODE === 'room'));
    }
  }
  // the robots' hats: a Santa hat, a witch's hat, a crown of flowers (the antenna steps aside under the first two)
  function dress(r) {
    if (r.hat) { r.hat.removeFromParent(); r.hat = null; }
    r.top.visible = decoKind === 'none' || decoKind === 'spring';
    if (decoKind === 'none') return;
    const h = r.hat = new THREE.Group(); h.position.y = 0.5; r.head.add(h);
    if (decoKind === 'xmas') {
      const flop = new THREE.Group(); flop.rotation.set(-0.15, 0, -0.42); flop.position.x = 0.04; h.add(flop);
      mesh(flop, geo('santa', () => new THREE.ConeGeometry(0.27, 0.5, 28)), M('#e63946', { roughness: 0.75, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') }), 0, 0.27, 0);
      mesh(flop, sphG(0.075), M('#ffffff', { roughness: 0.95, clearcoat: 0 }), 0, 0.53, 0);
      const brim = mesh(h, geo('brim', () => new THREE.TorusGeometry(0.29, 0.075, 12, 32)), M('#ffffff', { roughness: 0.95, clearcoat: 0 }), 0, 0.03, 0); brim.rotation.x = Math.PI / 2; brim.scale.set(1.12, 0.92, 1);
    } else if (decoKind === 'halloween') {
      const tilt = new THREE.Group(); tilt.rotation.set(-0.1, 0, 0.18); h.add(tilt);
      const dark = M('#2d2340', { roughness: 0.7 });
      mesh(tilt, cylG(0.46, 0.46, 0.025, 36), dark, 0, 0.015, 0); mesh(tilt, geo('witch', () => new THREE.ConeGeometry(0.25, 0.52, 28)), dark, 0, 0.28, 0);
      mesh(tilt, cylG(0.235, 0.25, 0.07, 28), M('#ff8a1f', { roughness: 0.5 }), 0, 0.06, 0);
    } else {
      const FL = ['#ff9fbf', '#ffffff', '#ffd6e2', '#ffe27a'];
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; mesh(h, sphG(0.06), M(FL[k % 4], { roughness: 0.7 }), Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.24, { cast: false }); mesh(h, sphG(0.035), M('#7cc27f', { roughness: 0.7 }), Math.cos(a + 0.26) * 0.31, 0.0, Math.sin(a + 0.26) * 0.25, { cast: false }); }
    }
    h.traverse((c) => { c.userData.agent = r.root.userData.agent; });
  }
  // how far into the evening it is, for the lights: nothing by day, all of it by night
  const nightF = () => { const x = Math.min(1, Math.max(0, (day.n - 0.2) / 0.6)); return x * x * (3 - 2 * x); };
  function decoStep(t) {
    const nf = nightF(), on = decoKind !== 'none' && !!decoG;
    bloom.enabled = on && !PX && nf > 0.04; bloom.strength = 0.15 + 0.45 * nf;
    if (!on) return;
    // a candle's flicker; a bulb's twinkle (or, for the steady ones, a slow breath)
    const flick = (ph) => 0.8 + 0.2 * (0.5 * Math.sin(t * 9.1 + ph) + 0.3 * Math.sin(t * 15.7 + ph * 2) + 0.2 * Math.sin(t * 3.3 + ph));
    for (const e of decoTw) {
      const tw = e.tw === false ? 0.75 + 0.25 * Math.sin(t * 0.8 + e.ph) : 0.5 + 0.5 * Math.sin(t * 2.3 + e.ph);
      switch (e.kind) {
        case 'bulb': e.m.emissiveIntensity = 0.7 + 0.3 * tw + nf * (1.0 + 2.4 * tw); break;
        case 'halo': e.m.opacity = nf * (0.08 + 0.32 * tw); break;
        case 'star': e.m.emissiveIntensity = 1 + nf * (2.4 + 0.6 * Math.sin(t * 1.6)); break;
        case 'flame': e.m.emissiveIntensity = 1.1 + nf * 2.4 * flick(e.ph); break;
        case 'cflame': e.m.color.copy(e.c).multiplyScalar(1 + nf * 1.6 * flick(e.ph)); break;
        case 'lantern': e.m.emissiveIntensity = 0.3 + nf * (1.0 + 0.1 * Math.sin(t * 1.3 + e.ph)); break;
        case 'ghost': e.m.emissiveIntensity = 0.15 + nf * (0.55 + 0.15 * Math.sin(t * 1.2)); break;
        case 'pool': e.m.opacity = nf * e.base * (e.flick ? flick(e.ph) : 1); break;
        case 'light': e.l.intensity = nf * e.base * (e.flick ? flick(e.ph) : 0.92 + 0.08 * Math.sin(t * 2.3 + e.ph)); break;
      }
    }
    for (const f of decoAnim) f(t);
  }
  function setDeco(k) {
    decoKind = DECOS[k] ? k : 'none';
    try { localStorage.setItem('office.deco', decoKind); } catch (e) {}
    decorate(); for (const r of robots) dress(r); decoMenu(); applyTheme();
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.44, 48), new THREE.MeshBasicMaterial({ color: '#3a63d8', transparent: true, opacity: 0.75, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.userData.noAO = 1; ring.visible = false; scene.add(ring);

  /* ── camera: a fixed angle fit to the box; drag to move, Ctrl+wheel to zoom ── */
  // the dot view looks down at 30°, so a floor tile is twice as wide as it is high and its edges step two across, one down
const CAM_DIR = new THREE.Vector3(1, 0.92, 1).normalize(), CAM_CLAY = CAM_DIR.clone(), CAM_DOT = new THREE.Vector3(1, 0.8165, 1).normalize();
  let VW = 1, VH = 1, zoom = 1; const pan = new THREE.Vector2(); let fit = { cx: 0, cy: 0, fw: 1, fh: 1 };
  const zv = el.querySelector('.ozv');
  function fitCamera() {
    const target = new THREE.Vector3(B.w / 2, 0.5, B.d / 2);
    camera.position.copy(target).addScaledVector(CAM_DIR, 80); camera.lookAt(target); camera.updateMatrixWorld();
    const v = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const x of [-0.3, B.w]) for (const h of [-0.35, WALL_H + 0.1]) for (const z of [-0.3, B.d]) { v.set(x, h, z).applyMatrix4(camera.matrixWorldInverse); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    let fw = (x1 - x0) * 1.03, fh = (y1 - y0) * 1.06; const asp = VW / VH; if (fw / fh < asp) fw = fh * asp; else fh = fw / asp;
    fit = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, fw, fh }; applyCamera();
  }
  function applyCamera() {
    const hw = fit.fw / 2 / zoom, hh = fit.fh / 2 / zoom;
    const lim = (v, half, full) => { const m = Math.max(0, full / 2 - half + 0.5); return Math.max(-m, Math.min(m, v)); };
    pan.x = lim(pan.x, hw, fit.fw); pan.y = lim(pan.y, hh, fit.fh);
    const cx = fit.cx + pan.x, cy = fit.cy + pan.y;
    camera.left = cx - hw; camera.right = cx + hw; camera.top = cy + hh; camera.bottom = cy - hh; camera.updateProjectionMatrix();
    zv.textContent = Math.round(zoom * 100) + '%';
  }
  function setZoom(z, sx = VW / 2, sy = VH / 2) {
    z = Math.max(0.8, Math.min(3, z));
    const nx = sx / VW - 0.5, ny = 0.5 - sy / VH;
    const px = fit.cx + pan.x + nx * fit.fw / zoom, py = fit.cy + pan.y + ny * fit.fh / zoom;
    zoom = z; pan.x = px - nx * fit.fw / zoom - fit.cx; pan.y = py - ny * fit.fh / zoom - fit.cy; applyCamera();
  }
  const v3 = new THREE.Vector3();
  const toScreen = (x, h, y) => { v3.set(x, h, y).project(camera); return [(v3.x + 1) / 2 * VW, (1 - v3.y) / 2 * VH]; };
  el.querySelector('[data-z=in]').addEventListener('click', () => setZoom(zoom * 1.2));
  el.querySelector('[data-z=out]').addEventListener('click', () => setZoom(zoom / 1.2));
  zv.addEventListener('click', () => { zoom = 1; pan.set(0, 0); applyCamera(); });
  zv.title = t('officeReset');

  /* ── ambient occlusion; glass, sprites, faces and light on the floor take no part in it ── */
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const base = new RenderPass(scene, camera); composer.addPass(base);
  const ao = new GTAOPass(scene, camera, 1, 1);
  ao.updateGtaoMaterial({ radius: 0.42, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 16, distanceFallOff: 1 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
  ao.blendIntensity = 0.85;
  { const base = ao._overrideVisibility.bind(ao); ao._overrideVisibility = function () { base(); this.scene.traverse((o) => { if ((o.userData.noAO || o.isSprite) && o.visible) { o.visible = false; this._visibilityCache.push(o); } }); }; }
  composer.addPass(ao);
  /* ── the dot view: the same room drawn small and blown up square by square, in three flat tones, with a dark line
     round each shape and a light one on its outer creases. The squares are fixed to the room (moving the view moves
     them whole), and zooming in makes them bigger, as in a picture drawn by hand. ── */
  const toonRamp = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
  toonRamp.minFilter = toonRamp.magFilter = THREE.NearestFilter; toonRamp.needsUpdate = true;
  // toon takes no light from the room's reflections, which keep the clay room soft and grey at night: a plain white
  // light of the same strength stands in for them, only while the dot view draws
  const dotAmb = new THREE.AmbientLight('#ffffff', 0); scene.add(dotAmb);
  // and its evening: a warm pool of lamplight over each corner of the room (its rugs), only in the dot view
  const dotLamps = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#ffb466', 0, 5, 1); l.visible = false; scene.add(l); return l; });
  const AMB_DAY = new THREE.Color('#e4dcff'), AMB_NIGHT = new THREE.Color('#a99ce0'), sunWas = new THREE.Color(), WARM = new THREE.Color('#ffe2b8');
  const toons = new WeakMap(), normalMat = new THREE.MeshNormalMaterial(), clearWas = new THREE.Color();
  function toonOf(m) {
    let o = toons.get(m); if (!o) { o = new THREE.MeshToonMaterial({ gradientMap: toonRamp }); toons.set(m, o); }
    for (const k of ['map', 'alphaMap', 'emissiveMap', 'vertexColors', 'side', 'alphaTest']) if (o[k] !== m[k]) { o[k] = m[k]; o.needsUpdate = true; }
    o.color.copy(m.color); o.emissive.copy(m.emissive); o.emissiveIntensity = m.emissiveIntensity;
    o.transparent = m.transparent; o.opacity = m.opacity; o.depthWrite = m.depthWrite; o.visible = m.visible;
    return o;
  }
  // squares per room unit at 100%
  const DOT_TPU = 22, DOT_SAT = 1.25, DOT_TINT = 0.7, DOT_CON = 1.1, DOT_NIGHT = 1.2;   // the grade: more colour, more contrast, the dark tones towards violet; the stand-in light at night
  class DotPass extends Pass {
    constructor() {
      super(); this.enabled = false; this.W = 1; this.H = 1;
      const nf = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
      this.rtC = new THREE.WebGLRenderTarget(1, 1, { ...nf, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1) });
      this.rtN = new THREE.WebGLRenderTarget(1, 1, nf);
      this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
        uniforms: { tCol: { value: this.rtC.texture }, tDep: { value: this.rtC.depthTexture }, tNor: { value: this.rtN.texture }, res: { value: new THREE.Vector2(1, 1) }, off: { value: new THREE.Vector2() }, p: { value: 3 }, H: { value: 1 }, range: { value: 1 }, sat: { value: 1 }, glow: { value: 0 }, tint: { value: 0 }, con: { value: 1 }, ink: { value: new THREE.Color('#2a2140') } },
        vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: `
          uniform sampler2D tCol, tDep, tNor; uniform vec2 res, off; uniform float p, H, range, sat, tint, con, glow; uniform vec3 ink;
          vec2 cell;
          float D(vec2 o){ return texture2D(tDep, (cell + o + .5) / res).r * range; }
          vec3 N(vec2 o){ return normalize(texture2D(tNor, (cell + o + .5) / res).rgb * 2. - 1.); }
          void main(){
            vec2 q = floor(vec2(gl_FragCoord.x / p + off.x, (H - gl_FragCoord.y) / p + off.y));
            cell = vec2(q.x, res.y - 1. - q.y);
            vec3 col = texture2D(tCol, (cell + .5) / res).rgb;
            vec3 gl = vec3(0.);
            for (int j = -3; j <= 3; j++) for (int i = -3; i <= 3; i++) {
              vec2 o = vec2(float(i), float(j)); float w = max(0., 1. - length(o) / 3.6);
              vec3 c = texture2D(tCol, (cell + o + .5) / res).rgb; gl += max(c - .9, 0.) * w;
            }
            float d = D(vec2(0.)); vec3 n = N(vec2(0.));
            if (d < range * .9999) {
              float dd = 0., ne = 0.;
              vec2 o[4]; o[0] = vec2(1., 0.); o[1] = vec2(-1., 0.); o[2] = vec2(0., 1.); o[3] = vec2(0., -1.);
              for (int i = 0; i < 4; i++) {
                float dn = D(o[i]); dd += clamp(dn - d, 0., 2.);
                vec3 nn = N(o[i]);
                ne += step(-.02, dn - d) * step(.02, dot(n - nn, normalize(vec3(-.5, 1., .35)))) * (1. - dot(n, nn));
              }
              if (dd > .07 + .3 * (1. - abs(n.z))) col = mix(col * .2, ink, .5);
              else if (ne > .12) col = col * 1.3 + .03;
            }
            col += gl * glow / 9.;
            float lu = dot(col, vec3(.2126, .7152, .0722));
            col = max(vec3(0.), mix(vec3(lu), col, sat));
            col *= mix(vec3(1.), vec3(.74, .66, 1.), (1. - smoothstep(.04, .7, lu)) * tint);
            col = pow(col, vec3(con));
            gl_FragColor = vec4(col, 1.);
          }`,
        depthTest: false, depthWrite: false,
      }));
    }
    setSize(w, h) { this.W = w; this.H = h; }
    render(r, writeBuffer) {
      const W = this.W, H = this.H, u = this.quad.material.uniforms, dpr = r.getPixelRatio();
      const p = Math.max(2, Math.round(Math.max(2, VW * zoom / fit.fw / DOT_TPU) * dpr));
      // the frustum widened to whole squares, its corner on the room's grid; the part of a square it starts in goes to the shader
      const L = camera.left, R = camera.right, T = camera.top, Bm = camera.bottom, ts = (R - L) / W * p;
      const lw = Math.ceil(W / p) + 1, lh = Math.ceil(H / p) + 1, l0 = Math.floor(L / ts) * ts, t0 = Math.ceil(T / ts) * ts;
      if (this.rtC.width !== lw || this.rtC.height !== lh) { this.rtC.setSize(lw, lh); this.rtN.setSize(lw, lh); }
      camera.left = l0; camera.right = l0 + lw * ts; camera.top = t0; camera.bottom = t0 - lh * ts; camera.updateProjectionMatrix();
      u.res.value.set(lw, lh); u.off.value.set((L - l0) / ts, (t0 - T) / ts); u.p.value = p; u.H.value = H; u.range.value = camera.far - camera.near; u.sat.value = DOT_SAT - 0.2 * day.n; u.glow.value = 0.5 + 1.5 * day.n; u.tint.value = DOT_TINT * (1 - 0.6 * day.n); u.con.value = DOT_CON;
      // the colour, in toon
      const swapped = [];
      scene.traverse((o) => { if (!o.isMesh) return; const m = o.material; if (Array.isArray(m) ? m.some((x) => x.isMeshStandardMaterial) : m?.isMeshStandardMaterial) { swapped.push(o, m); o.material = Array.isArray(m) ? m.map((x) => (x.isMeshStandardMaterial ? toonOf(x) : x)) : toonOf(m); } });
      dotAmb.intensity = scene.environmentIntensity * (1.3 + DOT_NIGHT * day.n);   // more at night, when the reflections are most of the light
      dotAmb.color.copy(AMB_DAY).lerp(AMB_NIGHT, day.n);
      renderer.toneMappingExposure = 1 - 0.2 * (1 - day.n);   // by day a little under, so the pale colours keep their hue
      const sunI = sun.intensity; sunWas.copy(sun.color); sun.intensity = sunI * 1.15; const hemiI = hemi.intensity; hemi.intensity = hemiI * 0.55;   // less fill, so the shade under things reads
      sun.color.lerp(WARM, 0.35 * (1 - day.n));
      const beams = []; scene.traverse((o) => { const m = o.material; if (m?.userData?.beam && o.visible) { beams.push(m, m.opacity); m.opacity = Math.min(1, m.opacity * 2.4); } });
      const lampOn = MODE === 'room' ? day.lights : 0;
      dotLamps.forEach((l, i) => { const at = lampSpots[i]; l.visible = true; l.intensity = at ? lampOn * 4.5 : 0; if (at) l.position.set(at[0], 2.6, at[1]); });
      r.setRenderTarget(this.rtC); r.clear(); r.render(scene, camera);
      dotAmb.intensity = 0; sun.intensity = sunI; hemi.intensity = hemiI; sun.color.copy(sunWas);
      for (let i = 0; i < beams.length; i += 2) beams[i].opacity = beams[i + 1];
      for (const l of dotLamps) l.visible = false;
      for (let i = 0; i < swapped.length; i += 2) swapped[i].material = swapped[i + 1];
      // the facing of each solid surface, for the light creases
      const hidden = [];
      scene.traverse((o) => { if (o.visible && (o.isSprite || o.isPoints || o.isLine || o.userData.noAO || (o.material && !Array.isArray(o.material) && o.material.transparent))) { o.visible = false; hidden.push(o); } });
      const bg = scene.background, fog = scene.fog, auto = r.shadowMap.autoUpdate, ca = r.getClearAlpha(); r.getClearColor(clearWas);
      scene.background = null; scene.fog = null; scene.overrideMaterial = normalMat; r.shadowMap.autoUpdate = false; r.setClearColor(0x8080ff, 1);
      r.setRenderTarget(this.rtN); r.clear(); r.render(scene, camera);
      scene.background = bg; scene.fog = fog; scene.overrideMaterial = null; r.shadowMap.autoUpdate = auto; r.setClearColor(clearWas, ca);
      for (const o of hidden) o.visible = true;
      camera.left = L; camera.right = R; camera.top = T; camera.bottom = Bm; camera.updateProjectionMatrix();
      r.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(r);
    }
  }
  const px = new DotPass();
  const pxBtn = el.querySelector('.opx-t button');
  function setPX(on, first) {
    PX = on; px.enabled = on; base.enabled = !on; ao.enabled = !on;
    sun.shadow.radius = on ? 1 : 5; renderer.toneMappingExposure = 1;
    CAM_DIR.copy(on ? CAM_DOT : CAM_CLAY); fitCamera();
    pxBtn.textContent = t('officeDot'); pxBtn.title = t('officeDotTip'); pxBtn.setAttribute('aria-pressed', String(on));
    try { localStorage.setItem('office.px', on ? '1' : '0'); } catch (e) {}
    if (!first) applyTheme();   // the dot view's own colours, or the clay room's
  }
  pxBtn.addEventListener('click', () => setPX(!PX));
  // the hour and the weather by hand: a menu under the ☀ button; "Live" follows the clock and the weather outside again
  const skyBtn = el.querySelector('.osky-t button'), skyPop = el.querySelector('.osky .oskypop');
  const SKY_ICON = { light: '💧', heavy: '🌊', dawn: '🌅', morning: '🌤', noon: '☀', afternoon: '☀', sunset: '🌇', evening: '🌆', night: '🌙', clear: '☀', cloudy: '⛅', overcast: '☁', fog: '🌫', rain: '🌧', storm: '⛈', snow: '❄' };
  function skyMenu() {
    const s = skySet(), chip = (grp, k, label) => `<button type="button" data-g="${grp}" data-k="${k}" aria-pressed="${String((s[grp] || '') === k)}">${k ? SKY_ICON[k] + ' ' : ''}${esc(label)}</button>`;
    skyPop.innerHTML = `<h5>${esc(t('officeSkyHour'))}</h5><div>${chip('h', '', t('officeSkyLive'))}${Object.keys(SKY_H).map((k) => chip('h', k, t('officeSkyH_' + k))).join('')}</div>`
      + `<h5>${esc(t('officeSkyWx'))}</h5><div>${chip('wx', '', t('officeSkyLive'))}${Object.keys(WX).map((k) => chip('wx', k, t('officeSkyW_' + k))).join('')}</div>`
      + `<h5>${esc(t('officeSkyAmt'))}</h5><div>${chip('amt', 'light', t('officeSkyA_light'))}${chip('amt', '', t('officeSkyA_normal'))}${chip('amt', 'heavy', t('officeSkyA_heavy'))}</div>`;
    const manual = !!(s.h || s.wx || s.amt);
    skyBtn.textContent = `${SKY_ICON[s.wx] || SKY_ICON[s.h] || '🕒'} ${manual ? t('officeSkyManual') : t('officeSkyLive')}`;
    skyBtn.title = t('officeSkyTip'); skyBtn.setAttribute('aria-pressed', String(manual));
  }
  // the menus over the room (time and weather, decorations): one open at a time; a click outside or Esc closes it
  const menus = [];
  function hudMenu(btn, pop) {
    const close = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    menus.push(close);
    btn.addEventListener('click', (e) => { e.stopPropagation(); const open = pop.hidden; for (const c of menus) c(); pop.hidden = !open; btn.setAttribute('aria-expanded', String(open)); });
    document.addEventListener('click', (e) => { if (!pop.hidden && !e.composedPath().includes(pop)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { e.stopPropagation(); close(); btn.focus(); } }, true);
  }
  hudMenu(skyBtn, skyPop);
  skyPop.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('button[data-g]'); if (!b) return;
    const s = skySet(); s[b.dataset.g] = b.dataset.k || null;
    try { localStorage.setItem('office.sky', JSON.stringify(s)); } catch (err) {}
    wx = WX[wxKind(wxNow)]; applyTheme(); wxField(); skyMenu();
  });
  // another office on the page (or another window) set it: follow
  addEventListener('storage', (e) => { if (e.key === 'office.sky') { wx = WX[wxKind(wxNow)]; applyTheme(); wxField(); skyMenu(); } else if (e.key === 'office.deco' && (e.newValue || 'none') !== decoKind) setDeco(e.newValue); });
  skyMenu();
  // the decorations: a menu under the 🎨 button
  const decoBtn = el.querySelector('.odeco-t button'), decoPop = el.querySelector('.odeco .oskypop');
  function decoMenu() {
    decoPop.innerHTML = `<h5>${esc(t('officeDecoTitle'))}</h5><div>${Object.keys(DECOS).map((k) => `<button type="button" data-k="${k}" aria-pressed="${String(k === decoKind)}">${DECOS[k]} ${esc(t('officeDeco_' + k))}</button>`).join('')}</div>`;
    decoBtn.textContent = `${DECOS[decoKind]} ${t('officeDeco_' + decoKind)}`;
    decoBtn.title = t('officeDecoTip'); decoBtn.setAttribute('aria-pressed', String(decoKind !== 'none'));
  }
  hudMenu(decoBtn, decoPop);
  decoPop.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button[data-k]'); if (b && b.dataset.k !== decoKind) setDeco(b.dataset.k); });
  decoMenu();
  // the outline round what the pointer is over, when a click there does something
  const outline = new OutlinePass(new THREE.Vector2(1, 1), scene, camera);
  outline.edgeStrength = 6; outline.edgeThickness = 1; outline.edgeGlow = 0;
  outline.visibleEdgeColor.set('#7b9cff'); outline.hiddenEdgeColor.set('#c3d0f7');   // hidden: the part behind something
  // laid over the room rather than added to it, so the line stays blue on a light floor too
  { const m = outline.overlayMaterial; m.fragmentShader = m.fragmentShader.replace('gl_FragColor = finalColor;', 'float a = clamp(finalColor.a, 0.0, 0.75); gl_FragColor = finalColor.a > 0.0001 ? vec4(finalColor.rgb / finalColor.a * a, a) : vec4(0.0);');
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.needsUpdate = true; }
  // the decorations' lights bloom at night: only what is far brighter than any lit surface (their bulbs, a star, a candle)
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.55, 1.4); bloom.enabled = false;
  composer.addPass(px); composer.addPass(outline); composer.addPass(bloom); composer.addPass(new OutputPass());
  function resize() {
    const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
    VW = r.width; VH = r.height;
    renderer.setSize(VW, VH, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(VW, VH); fitCamera();
  }
  new ResizeObserver(resize).observe(stage);
  setPX(PX, true);

  /* ── pointer: drag to move the view, click a robot to open the agent ── */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let hovered = null, drag = null, hot = null;
  const aim = (e) => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); };
  // the robot under the pointer: its id, and the whole robot (for the outline)
  function pickBot(e) {
    aim(e);
    for (const h of ray.intersectObjects(people.children, true)) if (h.object.visible && h.object.userData.agent && (!h.object.isSprite || h.object.userData.skin)) { let o = h.object; while (o.parent && o.parent !== people) o = o.parent; return { id: h.object.userData.agent, root: o }; }
    return null;
  }
  const pick = (e) => pickBot(e)?.id ?? null;
  // what a click under the pointer would do, and what to outline for it: a robot, the way out, the bookcases, a desk
  // with someone at it (or the free seat, for a new agent)
  function target(e) {
    const b = pickBot(e), a = b && agents.get(b.id.split('#')[0]);
    if (a) return { kind: 'bot', id: b.id, objs: [b.root], act: () => (a.sec ? api.openAssistant?.() : talk(a)) };
    if (b) return { kind: 'bot', id: b.id, objs: [], act: null };
    if (pickExit(e)) return { kind: 'exit', objs: exitHits, act: () => api.leave?.() };
    if (pickLib(e)) return { kind: 'lib', objs: libParts, act: () => api.files?.() };
    if (!deskScreens.length) return null;
    aim(e);
    const hit = ray.intersectObjects(deskScreens.flatMap((sc) => sc.parts), true)[0]; if (!hit) return null;
    const sc = hit.object.userData.desk, who = sc?.find?.(); if (!sc) return null;
    if (who) return { kind: 'desk', objs: sc.parts, act: () => (who.sec ? api.openAssistant?.() : talk(who)) };
    if (MODE === 'room' && sc.i >= 0 && sc.i === newSeat && api.newAgent) return { kind: 'desk', objs: sc.parts, act: () => api.newAgent() };
    return null;
  }
  function setHot(h) {
    hot = h; hovered = h?.kind === 'bot' ? h.id : null;
    outline.selectedObjects = h?.objs || [];
    canvas.classList.toggle('hot', !!h?.act);
    const out = h?.kind === 'exit';
    if (out !== hoverExit) { hoverExit = out; for (const m of exitMats) m.emissive.set(out ? '#3a63d8' : '#000000').multiplyScalar(out ? 0.25 : 0); }
  }
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 4) { drag.moved = true; canvas.classList.add('drag'); if (hot) setHot(null); }
      if (drag.moved) { pan.x = drag.px - dx / VW * fit.fw / zoom; pan.y = drag.py + dy / VH * fit.fh / zoom; applyCamera(); }
      return;
    }
    setHot(target(e));
  });
  function lightRoom(room) { if (room === hoverRoom) return; hoverRoom = room; for (const [k, m] of BL.rugs) m.emissive.set(k === room ? '#3a63d8' : '#000000').multiplyScalar(k === room ? 0.14 : 0); }
  canvas.addEventListener('pointerup', (e) => { const d = drag; drag = null; canvas.classList.remove('drag'); if (d && !d.moved) target(e)?.act?.(); else setHot(target(e)); });
  canvas.addEventListener('pointerleave', () => setHot(null));
  // the room of the building whose sign is under the pointer
  let hoverRoom = null, exitHits = [], exitMats = [], hoverExit = false, libHits = [], libParts = [];
  function pickLib(e) {
    if (MODE !== 'room' || !libHits.length) return false;
    aim(e); return ray.intersectObjects(libHits, false).length > 0;
  }
  function pickExit(e) {
    if (MODE !== 'room' || !exitHits.length) return false;
    aim(e); return ray.intersectObjects(exitHits, false).length > 0;
  }
  stage.addEventListener('wheel', (e) => { e.preventDefault(); const r = canvas.getBoundingClientRect(); setZoom(zoom * Math.exp(-e.deltaY * 0.0012), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

  /* ── the agents ── */
  const agents = new Map();   // session name → agent
  const seats = new Map();    // session name → desk index (kept while it is on the page)
  let leaderName = null, project = null, dirtyPlates = true, approvals = new Map();
  const FACE = { idle: 'working', walking: 'working', pack: 'working', carry: 'working', typing: 'working', reading: 'working', web: 'working', sip: 'working', visit: 'working', doze: 'waiting', sofadoze: 'waiting', sleep: 'resting', ask: 'asking' };
  function newAgent(s, leader) {
    const look = api.look(s, leader);
    const a = { name: s.name, s, leader, look, lookKey: look.c + look.acc, pos: [0, 0], path: [], lift: 0, liftTo: 0, size: leader ? 1.34 : 1.2, mode: 'typing', ang: 0, angTo: 0, vis: 0, phase: Math.random() * 10, place: null, spot: null, want: null, wantSince: 0, arrivedAt: 0, minis: [] };
    a.r = makeRobot(a.name, look);
    a.chip = document.createElement('div'); a.chip.className = 'act hide'; ov.append(a.chip);
    // a request's bubble answers it here (allow, deny) or opens it; any other bubble picks the agent
    a.chip.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-a]'), ask = approvals.get(a.name);
      if (b && ask) { for (const x of a.chip.querySelectorAll('button')) x.disabled = true; answer(a, ask, b.dataset.a); return; }
      if (a.sec) api.openAssistant?.(); else if (ask) api.open(a.s); else talk(a);
    });
    return a;
  }
  function dropAgent(a) { a.r.dispose(); a.chip.remove(); for (const m of a.minis) m.r.dispose(); }
  /* ── one whose session has gone: it packs a box where it is and carries it out of the door (in the building, out
     through the lobby), then it is gone ── */
  const leavers = [];
  function leave(a) {
    const cur = a.spot || { p: a.pos, via: [] }, from = cur.via.length ? cur.via[cur.via.length - 1] : cur.p;
    let path = null;
    if (MODE === 'bldg' && BL.byKey.has(a.room)) path = [...cur.via, ...doorWay(a.room), BL.lobbyDoor, [BL.lobbyDoor[0], B.d + 0.8]];
    else if (MODE === 'room' && exitHits.length) { const z = S(7.875), c = COLS[COLS.length - 1]; path = [...cur.via, ...lanePath(from, [c, L.ROWS.at(-1)]), [c, z], [GX + 0.8, z]]; }
    a.path = (path || []).filter((p, i, arr) => (i === 0 ? Math.hypot(p[0] - a.pos[0], p[1] - a.pos[1]) > 0.01 : Math.hypot(p[0] - arr[i - 1][0], p[1] - arr[i - 1][1]) > 0.01));
    a.arrive = null; a.liftTo = 0; a.leaving = { t0: performance.now(), door: !!path };
    for (const m of a.minis) m.r.dispose(); a.minis = [];
    a.leaving.box = boxFor(a, 0.001);
    a.chip.className = 'act dim'; a.chip.innerHTML = `<b>${esc(api.name(a.s))}</b>📦 ${esc(t('officeLeaving'))}`;
    leavers.push(a);
  }
  // a cardboard box held in front, its desk plant peeking out
  function boxFor(a, size) {
    const box = new THREE.Group(); box.position.set(0, 0.15, 0.3); box.scale.setScalar(size); a.r.rig.add(box);
    mesh(box, rbox(0.4, 0.24, 0.28, 0.02), M('#c9a06a', { roughness: 0.85, clearcoat: 0 }));
    mesh(box, rbox(0.41, 0.012, 0.07, 0.004), M('#ead6a6', { roughness: 0.6, clearcoat: 0 }), 0, 0.122, 0, { cast: false });
    mesh(box, sphG(0.07), M('leaf', { roughness: 0.7 }), 0.1, 0.15, -0.04);
    return box;
  }
  // one new on the page: in at the door with its box, to where it is to be, where it unpacks
  function enter(a) {
    let start = null;
    if (MODE === 'bldg') start = { p: [BL.lobbyDoor[0], B.d + 0.8], via: [BL.lobbyDoor], face: [0, -1], room: 'lobby' };
    else if (exitHits.length) { const z = S(7.875), c = COLS[COLS.length - 1]; start = { p: [GX + 0.8, z], via: [[c, z], [c, L.ROWS.at(-1)]], face: [-1, 0] }; }
    if (!start) return;
    const to = a.place;
    a.pos = [...start.p]; a.spot = start; a.lift = a.liftTo = 0; a.vis = 0; a.ang = a.angTo = angOf(start.face);
    a.entering = { box: boxFor(a, 1) };
    go(a, to); a.want = to;
  }
  const pastDoor = (a) => Math.min(1, Math.max(0, MODE === 'bldg' ? (B.d + 0.3 - a.pos[1]) / 0.9 : (GX + 0.5 - a.pos[0]) / 0.9));
  function dropLeavers() { for (const a of leavers) dropAgent(a); leavers.length = 0; }
  function put(a, place) { const s = spotOf(a, place); a.pos = [...s.p]; a.spot = s; a.place = place; a.ang = a.angTo = angOf(s.face); a.lift = a.liftTo = s.lift; a.arrivedAt = performance.now(); }
  function go(a, place) {
    const tgt = spotOf(a, place), cur = a.spot || { p: a.pos, via: [] };
    const fromNet = cur.via.length ? cur.via[cur.via.length - 1] : cur.p, toNet = tgt.via.length ? tgt.via[tgt.via.length - 1] : tgt.p;
    a.path = (MODE === 'bldg' ? bpath(cur, tgt) : [...cur.via, ...lanePath(fromNet, toNet), ...[...tgt.via].reverse().slice(1), tgt.p]).filter((p, i, arr) => (i === 0 ? Math.hypot(p[0] - a.pos[0], p[1] - a.pos[1]) > 0.01 : Math.hypot(p[0] - arr[i - 1][0], p[1] - arr[i - 1][1]) > 0.01));
    a.spot = null; a.place = place; a.liftTo = 0;
    a.arrive = () => { a.spot = tgt; a.angTo = angOf(tgt.face); a.liftTo = tgt.lift; a.arrivedAt = performance.now(); dirtyPlates = true; };
    dirtyPlates = true;
    const k = place.split(':')[0];
    if (!['desk', 'lead', 'bdesk', 'reception'].includes(k)) log(a, '→ ' + placeName(a, place) + (a.s.state === 'working' && a.s.activity ? ' · ' + (ICON[a.s.activity.kind] || '') + ' ' + api.actText(a.s.activity) : ''));
  }
  // where an agent is, in words
  function placeName(a, place) {
    const [k, i] = (place || '').split(':');
    if (k === 'secvisit' || k === 'bvisit') { const to = agents.get(place.slice(k.length + 1)); return to ? t('officeAtOf', { x: api.name(to.s) }) : t('officeAtVisit'); }
    if (k === 'visit') { const to = [...agents.values()].find((x) => !x.leader && x.desk === +i); return to ? t('officeAtOf', { x: api.name(to.s) }) : t('officeAtVisit'); }
    return t({ desk: 'officeAtDesk', bdesk: 'officeAtDesk', lead: a.leader ? 'officeAtDesk' : 'officeLead', lib: 'officeLib', web: 'officeBrowser', pantry: 'officePantry', sofa: 'officeLounge', bean: 'officeBreak', bbean: 'officeLounge', visitlead: 'officeLead', reception: 'officeReception' }[k] || 'officeAtDesk');
  }
  const home = (a) => (a.sec ? 'reception' : MODE === 'bldg' ? 'bdesk' : a.leader ? 'lead' : 'desk');
  // a place is held by the one in it, then by the one on its way there (or waiting to go)
  function claims() {
    const taken = new Map();
    for (const a of agents.values()) if (a.place) taken.set(a.place, a);
    for (const a of agents.values()) if (a.want && !taken.has(a.want)) taken.set(a.want, a);
    return taken;
  }
  // straight to where its state calls for, without the walk
  function settle(a) { const w = wanted(a, claims(), Date.now()); if (w !== a.place) put(a, w); a.want = a.place; }
  // the place a session's state calls for; shared places are handed out one each
  const subsRunning = (s) => (s.subagents || []).some((x) => x.running);
  function wanted(a, taken, now) {
    const s = a.s, ask = approvals.get(a.name);
    if (ask) return home(a);
    const mine = (id) => !taken.has(id) || taken.get(id) === a;
    const free = (k, n) => { for (let j = 0; j < n; j++) { const id = k + ':' + j; if (mine(id)) return id; } return null; };
    if (a.sec) { const to = secTarget(); return to && mine('secvisit:' + to) ? 'secvisit:' + to : 'reception'; }
    // its turn over with subagents still at work (in the background): it stays at its desk, with them; the wait for
    // the lounge counts from when they are done
    if (s.state !== 'working' && subsRunning(s)) { a.waitSince = now; return home(a); }
    if (MODE === 'bldg') {
      // in its project's room: at its desk, by a teammate's desk with a message, on a bean bag when idle for long or done
      const bean = () => free('bbean:' + (BL.byKey.get(a.room)?.i ?? 0), 2);
      if (s.state === 'working') {
        const to = s.activity?.kind === 'talk' && a.talkTo && agents.get(a.talkTo);
        if (to && to !== a && to.room === a.room && !to.sec) { const id = 'bvisit:' + to.name; return mine(id) ? id : home(a); }
        return home(a);
      }
      if (s.state === 'waiting') {
        if (!a.waitSince) a.waitSince = Math.min(now, s.activityAt || now);
        return now - a.waitSince > 5 * 60000 ? bean() || home(a) : home(a);
      }
      return bean() || home(a);
    }
    if (s.state === 'working') {
      const k = s.activity?.kind;
      if (k === 'read' || k === 'search') return free('lib', LIB.length) || home(a);
      if (k === 'web') return free('web', WEB.length) || home(a);
      if (k === 'talk') {
        // a message: to the desk of the one it is for (the leader's corner for the leader)
        const to = a.talkTo && agents.get(a.talkTo);
        if (to && to !== a) {
          if (to.leader) return free('visitlead', 3) || home(a);
          const id = 'visit:' + to.desk;
          return mine(id) ? id : home(a);
        }
        if (!a.leader && leaderName && agents.has(leaderName)) return free('visitlead', 3) || home(a);
      }
      return home(a);
    }
    if (s.state === 'waiting') {
      if (!a.waitSince) a.waitSince = Math.min(now, s.activityAt || now);
      const waited = now - a.waitSince;
      if (waited > 5 * 60000) return free('sofa', 2) || free('bean', 3) || free('pantry', 2) || home(a);
      if (waited > 60000) return free('pantry', 2) || free('sofa', 2) || home(a);
      return home(a);
    }
    // its session is over: asleep on the sofa, or at its desk when the lounge is full
    return free('sofa', 2) || free('bean', 3) || home(a);
  }
  function modeAt(a) {
    if (a.path.length) return a.entering ? 'carry' : 'walking';
    const k = (a.place || '').split(':')[0], st = approvals.has(a.name) ? 'ask' : a.s.state;
    if (a.sec) return st === 'ask' ? 'ask' : k !== 'reception' ? 'visit' : st === 'working' ? 'typing' : st === 'resting' ? 'doze' : 'idle';
    // awake while its subagents work, looking on
    if (k === 'desk' || k === 'lead' || k === 'bdesk') return st === 'ask' ? 'ask' : st === 'working' ? 'typing' : subsRunning(a.s) ? 'idle' : st === 'waiting' ? 'doze' : 'sleep';
    if (k === 'lib') return 'reading';
    if (k === 'web') return 'web';
    if (k === 'pantry') return 'sip';
    if (k === 'sofa' || k === 'bean' || k === 'bbean') return st === 'resting' ? 'sleep' : 'sofadoze';
    if (k === 'visitlead' || k === 'visit' || k === 'bvisit') return 'visit';
    return 'typing';
  }
  /* ── the assistant (the monitor's secretary): at its desk by the way in (the lobby's, in the building); when it
     works on an agent (a message, a look at its conversation, a nudge, an answer to its request) it goes to that
     agent's desk while it is at it, then back ── */
  const SEC = 'monitor-assistant';
  function secSync() {
    const info = api.assistant?.(); let a = agents.get(SEC);
    if (!info) { if (a) { dropAgent(a); agents.delete(SEC); } return; }
    const s = { name: SEC, nick: 'Assistant', nickKo: t('assistTitle'), short: t('assistTitle'), state: info.state === 'working' ? 'working' : info.exists ? 'waiting' : 'resting' };
    const look = api.look(s, false);
    if (a && a.lookKey !== look.c + look.acc) { dropAgent(a); agents.delete(SEC); a = null; }
    if (!a) { a = newAgent(s, false); a.sec = true; agents.set(SEC, a); put(a, 'reception'); a.want = a.place; }
    a.s = s; a.info = info;
  }
  // the agent it is busy with: while its turn lasts, or a little after the last thing it did about it
  function secTarget() {
    const info = agents.get(SEC)?.info, act = info?.act, now = Date.now();
    if (!act?.agent || act.agent === SEC || !agents.has(act.agent)) return null;
    const age = now - act.at;
    return age < 120000 && (age < 15000 || info.state === 'working') ? act.agent : null;
  }
  const plateClick = (i) => {
    const a = [...agents.values()].find((x) => (i === 'lead' ? x.leader : !x.leader && x.desk === i));
    if (a) talk(a); else if (i === newSeat) api.newAgent();
  };
  let newSeat = -1;


  /* ── the building: every project a glass-fronted room off one corridor, the assistant at the lobby's desk; a room
     grows with its crew, a second row of rooms faces the first across the corridor once there are more than four ── */
  const DX = 2.4, DZ = 1.9;
  let BL = { rooms: [], byKey: new Map(), rugs: new Map(), CY: 0, sig: '' };
  function bplan(projects) {
    const sized = projects.map((p, i) => { const n = Math.max(1, (p.sessions || []).length + leavers.filter((a) => a.room === p.key).length), cols = n <= 4 ? 2 : n <= 9 ? 3 : 4; return { p, key: p.key, i, cols, rows: Math.ceil(n / cols), w: cols * DX + 0.45 }; });
    const nA = sized.length > 4 ? Math.ceil(sized.length / 2) : sized.length, A = sized.slice(0, nA), Bq = sized.slice(nA);
    const RA = Math.max(1, ...A.map((r) => r.rows)), RB = Bq.length ? Math.max(1, ...Bq.map((r) => r.rows)) : 0;
    const DA = 3.15 + (RA - 1) * DZ, CW = 1.7, zB = DA + CW, DB = RB ? 3.45 + (RB - 1) * DZ : 0;
    const rooms = []; let x = 0;
    for (const r of A) { rooms.push({ ...r, x0: x, x1: x + r.w, z0: 0, z1: DA, front: 's', aisle: DA - 1.3, beansZ: DA - 0.6 }); x += r.w; }
    const xa = x; x = 0;
    for (const r of Bq) { rooms.push({ ...r, x0: x, x1: x + r.w, z0: zB, z1: zB + DB, front: 'n', aisle: zB + 1.3, beansZ: zB + 0.6 }); x += r.w; }
    for (const r of rooms) { r.doorX = r.x0 + 0.85; r.beans = [[r.x1 - 0.8, r.beansZ], [r.x1 - 1.85, r.beansZ]]; }
    const XE = Math.max(xa, x, 4), LW = 4.9, CY = DA + CW / 2;
    const recX = XE + 1.7;
    return { rooms, byKey: new Map(rooms.map((r) => [r.key, r])), rugs: new Map(), CY, DA, zB, XE, W: XE + LW, D: Math.max(zB + DB, DA + CW + 1.6),
      rec: { X: recX, Y: CY - 0.4, seat: [recX + 0.25, CY], top: { x: recX + 0.6, y: CY - 0.55, w: 0.9, d: 1.1 }, mon: [recX + 1.02, CY] }, lobbyDoor: [XE + 0.6, CY],
      sig: rooms.map((r) => r.key + ':' + r.cols + 'x' + r.rows).join('|') };
  }
  function bdeskOf(room, i) {
    const c = i % room.cols, r = Math.floor(i / room.cols), X = room.x0 + 0.75 + c * DX, Y = room.front === 's' ? room.z0 + 0.6 + r * DZ : room.z0 + 1.85 + r * DZ;
    return { X, Y, seat: [X + 0.25, Y + 0.4], top: { x: X + 0.6, y: Y - 0.15, w: 0.9, d: 1.1 }, mon: [X + 1.02, Y + 0.4] };
  }
  function bspot(a, place) {
    const k = place.split(':')[0], arg = place.slice(k.length + 1);
    if (k === 'reception') return { p: BL.rec.seat, via: [BL.lobbyDoor], face: [1, 0], lift: SEAT_H, seat: true, room: 'lobby' };
    if (k === 'bdesk') {
      const room = BL.byKey.get(a.room); if (!room) return { p: a.pos, via: [], face: TO_VIEWER, lift: 0 };
      const d = bdeskOf(room, a.desk); return { p: d.seat, via: [[d.X - 0.4, d.seat[1]], [d.X - 0.4, room.aisle]], face: [1, 0], lift: SEAT_H, seat: true, room: room.key };
    }
    if (k === 'bbean') {
      const [ri, j] = arg.split(':').map(Number), room = BL.rooms.find((r) => r.i === ri); if (!room) return { p: a.pos, via: [], face: TO_VIEWER, lift: 0 };
      const q = room.beans[j]; return { p: [q[0] + 0.05, q[1] + 0.05], via: [[q[0] + 0.05, room.aisle]], face: TO_VIEWER, lift: 0.3, room: room.key };
    }
    if (k === 'bvisit' || k === 'secvisit') {
      const to = agents.get(arg), room = to && BL.byKey.get(to.room); if (!room) return { p: a.pos, via: [], face: TO_VIEWER, lift: 0 };
      const d = bdeskOf(room, to.desk), y = d.Y + 1.25;
      return { p: [d.seat[0] + (k === 'secvisit' ? 0.7 : 0.05), y], via: [[d.X - 0.4, y], [d.X - 0.4, room.aisle]], face: [0, -1], lift: 0, room: room.key };
    }
    return { p: a.pos, via: [], face: TO_VIEWER, lift: 0 };
  }
  // out along its room's aisle to the door, down the corridor, in at the other door
  const doorWay = (key) => { const r = BL.byKey.get(key); return r ? [[r.doorX, r.aisle], [r.doorX, BL.CY]] : []; };
  function bpath(cur, tgt) {
    const out = [...cur.via];
    if (cur.room !== tgt.room) out.push(...doorWay(cur.room), ...doorWay(tgt.room).reverse());
    return [...out, ...[...tgt.via].reverse(), tgt.p];
  }
  function buildBuilding() {
    const W = clearWorld(), keep = (x) => { trash.push(x); return x; };
    const { rooms, CY, DA, XE } = BL, GW = B.w, GD = B.d;
    planks(GW, GD, keep);
    const rug = (x, y, w, d, key, room) => {
      const tx = keep(tex(Math.min(2048, Math.round(w * 90)), Math.min(2048, Math.round(d * 90)), (g, cw, ch) => { g.fillStyle = '#ececec'; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([2, 9]); g.lineCap = 'round'; rr(g, 16, 16, cw - 32, ch - 32, 14); g.stroke(); }));
      const m = keep(new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.95, sheen: 0.6, sheenRoughness: 0.8 })); m.color.set(C(key)); themed.push([m, key]);
      const r = pbox(W, x, y, 0, w, d, 0.035, m, 0.017, { cast: false });
      if (room) BL.rugs.set(room, m);
    };
    // the corridor and the lobby
    rug(0.15, DA + 0.2, XE - 0.3, CY - DA - 0.2 + 0.65, 'rugMid');
    rug(XE + 0.3, 0.35, GW - XE - 0.6, GD - 0.7, 'rugLead');
    const KEYS = ['rugMeet', 'rugLib', 'rugLounge', 'rugPantry', 'rugMid', 'rugLead'];
    for (const r of rooms) rug(r.x0 + 0.2, r.z0 + 0.2, r.w - 0.4, r.z1 - r.z0 - 0.4, KEYS[r.i % KEYS.length], r.key);
    // the back wall (north) and the side wall (west), a window in each room's
    const T = 0.22, wallR = M('wallR', { roughness: 0.85, clearcoat: 0 }), wallL = M('wallL', { roughness: 0.85, clearcoat: 0 });
    const WZ = [0.85, 2.45], winsY = rooms.filter((r) => r.front === 's').map((r) => { const c = (r.x0 + r.x1) / 2, h = Math.min(1.3, r.w / 2 - 0.9); return [c - h, c + h]; });
    winsY.push([XE + 1.95, GW - 0.9]);
    const winsX = [[0.9, DA - 0.9]], rowB = rooms.filter((r) => r.front === 'n'); if (rowB.length) winsX.push([BL.zB + 1.0, GD - 0.9]);
    const wallRun = (len, wins, zz, put) => { let s = 0; for (const [a, b] of wins) { put(s, a, 0, WALL_H); put(a, b, 0, zz[0]); put(a, b, zz[1], WALL_H); s = b; } put(s, len, 0, WALL_H); };
    const piece = (len, h) => keep(new THREE.BoxGeometry(len, h, T));
    wallRun(GW, winsY, WZ, (a, b, z1, z2) => { if (b - a > 0.001) mesh(W, piece(b - a, z2 - z1), wallR, (a + b) / 2, (z1 + z2) / 2, -T / 2); });
    wallRun(GD, winsX, WZ, (a, b, z1, z2) => { if (b - a > 0.001) { const m = mesh(W, piece(b - a, z2 - z1), wallL, -T / 2, (z1 + z2) / 2, (a + b) / 2); m.rotation.y = Math.PI / 2; } });
    pbox(W, -T, -T, 0, T, T, WALL_H, wallL, 0.005);
    pbox(W, -T - 0.04, -T - 0.04, WALL_H, GW + T + 0.04, T + 0.08, 0.09, M('cap'), 0.03); pbox(W, -T - 0.04, -0.04, WALL_H, T + 0.08, GD + 0.04, 0.09, M('cap'), 0.03);
    const skyBasic = keep(new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false })), frame = M('frame', { roughness: 0.4, clearcoat: 0.4 }); skyMats.push(skyBasic);
    for (const [a, b] of winsY) { wxOver(W, mesh(W, keep(new THREE.PlaneGeometry(b - a, WZ[1] - WZ[0])), skyBasic, (a + b) / 2, (WZ[0] + WZ[1]) / 2, -T + 0.02, { cast: false, recv: false }), 0, 0.03); pbox(W, a - 0.04, -T - 0.02, WZ[0] - 0.06, b - a + 0.08, T + 0.08, 0.07, frame, 0.025); pbox(W, a - 0.04, -T - 0.02, WZ[1] - 0.01, b - a + 0.08, T + 0.04, 0.07, frame, 0.025); }
    for (const [a, b] of winsX) { const pl = mesh(W, keep(new THREE.PlaneGeometry(b - a, WZ[1] - WZ[0])), skyBasic, -T + 0.02, (WZ[0] + WZ[1]) / 2, (a + b) / 2, { cast: false, recv: false }); pl.rotation.y = Math.PI / 2; wxOver(W, pl, 0.03, 0); pbox(W, -T - 0.02, a - 0.04, WZ[0] - 0.06, T + 0.08, b - a + 0.08, 0.07, frame, 0.025); pbox(W, -T - 0.02, a - 0.04, WZ[1] - 0.01, T + 0.04, b - a + 0.08, 0.07, frame, 0.025); }
    const beamMat = keep(new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: day.beam[0] * wx.beam, color: day.beam[1] })); beamMat.userData.beam = 1;
    for (const [a, b] of winsY) { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([[a, 0], [b, 0], [b + 1.2, 2.6], [a + 1.2, 2.6]].flatMap(([x, y]) => [x, 0.045, y]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 2, 1, 0, 3, 2]); const m = new THREE.Mesh(g, beamMat); m.userData.noAO = 1; W.add(m); }
    // glass between the rooms and on their fronts, a door gap in each front
    const glassMat = keep(new THREE.MeshPhysicalMaterial({ color: C('glass'), roughness: 0.08, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); themed.push([glassMat, 'glass']);
    const rail = M('frame', { roughness: 0.4, clearcoat: 0.4 }), GH = 1.9;
    const glassY = (y, x1, x2) => { if (x2 - x1 < 0.05) return; const g = mesh(W, keep(new THREE.PlaneGeometry(x2 - x1, GH)), glassMat, (x1 + x2) / 2, GH / 2, y, { cast: false, recv: false }); g.userData.noAO = 1; pbox(W, x1, y - 0.03, GH - 0.02, x2 - x1, 0.06, 0.06, rail, 0.025); pbox(W, x1, y - 0.03, 0, x2 - x1, 0.06, 0.05, rail, 0.02); [x1, x2].forEach((x) => pbox(W, x - 0.03, y - 0.03, 0, 0.06, 0.06, GH, rail, 0.02)); };
    const glassX = (x, y1, y2) => { const g = mesh(W, keep(new THREE.PlaneGeometry(y2 - y1, GH)), glassMat, x, GH / 2, (y1 + y2) / 2, { cast: false, recv: false }); g.rotation.y = Math.PI / 2; g.userData.noAO = 1; pbox(W, x - 0.03, y1, GH - 0.02, 0.06, y2 - y1, 0.06, rail, 0.025); pbox(W, x - 0.03, y1, 0, 0.06, y2 - y1, 0.05, rail, 0.02); [y1, y2].forEach((y) => pbox(W, x - 0.03, y - 0.03, 0, 0.06, 0.06, GH, rail, 0.02)); };
    for (const r of rooms) {
      const fz = r.front === 's' ? r.z1 : r.z0;
      glassY(fz, r.x0 + 0.05, r.doorX - 0.55); glassY(fz, r.doorX + 0.55, r.x1 - 0.05);
      glassX(r.x1, r.z0, r.z1);
      // desks, bean bags, a plant
      for (let i = 0; i < r.cols * r.rows; i++) {
        const d = bdeskOf(r, i), find = () => [...agents.values()].find((x) => !x.sec && x.room === r.key && x.desk === i);
        desk(W, d, i, find); chairsOf.push({ c: chair(W, d.seat[0], d.seat[1], [1, 0], C('chair')), find });
      }
      r.beans.forEach(([x, y], j) => { const c = ['#ffd7a8', '#cfe0ff', '#cdeedd'][(r.i + j) % 3]; const m = mesh(W, sphG(0.42), M(c, { roughness: 0.95, clearcoat: 0, sheen: 0.7, sheenRoughness: 0.7, sheenColor: new THREE.Color('#ffffff') }), x, 0.26, y); m.scale.set(1, 0.6, 1); const tp = mesh(W, sphG(0.28), m.material, x - 0.06, 0.48, y - 0.06); tp.scale.set(1, 0.55, 1); });
      const py = r.front === 's' ? r.z0 + 0.4 : r.z1 - 0.4; pcyl(W, r.x1 - 0.4, py, 0, 0.17, 0.32, M('pot', { roughness: 0.7 })); mesh(W, sphG(0.24), M('leaf', { roughness: 0.7 }), r.x1 - 0.4, 0.58, py).scale.set(1, 1.15, 1);
      // its sign over the room: the way in (placed before the robots' labels)
      const lz = r.front === 's' ? 0.05 : r.z0;
      r.chip = staticChip('wallbtn roomsign', [(r.x0 + r.x1) / 2, r.front === 's' ? WALL_H - 0.2 : GH + 0.12, lz], 'bottom', 1, () => api.enter?.(r.key), '');
      r.chip.el.addEventListener('pointerenter', () => lightRoom(r.key)); r.chip.el.addEventListener('pointerleave', () => lightRoom(null));
    }
    // the lobby: the assistant's counter, plants, the way in
    const d = BL.rec;
    clockOn(W, XE + 0.35, XE + 1.6, 1.75, 2.24);
    desk(W, d, -2, () => agents.get(SEC)); chair(W, d.seat[0], d.seat[1], [1, 0], PALETTE[5][0]);
    const counter = M('desk', { roughness: 0.45, clearcoat: 0.35 });
    pbox(W, d.top.x + d.top.w, d.top.y - 0.25, 0, 0.12, d.top.d + 0.5, 1.0, counter, 0.04); pbox(W, d.top.x - 0.1, d.top.y - 0.25, 0, d.top.w + 0.22, 0.12, 1.0, counter, 0.04); pbox(W, d.top.x - 0.1, d.top.y + d.top.d + 0.13, 0, d.top.w + 0.22, 0.12, 1.0, counter, 0.04);
    pbox(W, d.top.x + d.top.w - 0.05, d.top.y - 0.3, 1.0, 0.24, d.top.d + 0.6, 0.05, M('#f9f7f3', { roughness: 0.3, clearcoat: 0.5 }), 0.02);
    for (const [x, y, k] of [[GW - 0.5, 0.5, 1.1], [XE + 0.5, 0.5, 0.9], [GW - 0.5, GD - 0.6, 1]]) { pcyl(W, x, y, 0, 0.2 * k, 0.38 * k, M('pot', { roughness: 0.7 })); mesh(W, sphG(+(0.3 * k).toFixed(3)), M('leaf', { roughness: 0.7 }), x, 0.72 * k, y).scale.set(1, 1.2, 1); mesh(W, sphG(+(0.2 * k).toFixed(3)), M('leafD', { roughness: 0.7 }), x + 0.08, 1.0 * k, y - 0.05); }
    staticChip('zone', [d.seat[0] + 0.5, 0, d.top.y + d.top.d + 0.75], 'center-hide', 5, null, t('officeReception'));
    decorate();
    fitCamera(); wxField(); dirtyPlates = true;
  }
  // the page hands in every project on every poll, for the building
  function building(data) {
    const fresh = MODE !== 'bldg';
    if (fresh) { MODE = 'bldg'; project = null; selected = null; sideKey = ''; feedBox.innerHTML = `<div class="none">${esc(t('officeFeedNone'))}</div>`; for (const a of agents.values()) dropAgent(a); agents.clear(); seats.clear(); dropLeavers(); BL.sig = ''; }
    approvals = new Map(); for (const x of data?.approvals || []) if (x.session && !approvals.has(x.session)) approvals.set(x.session, x);
    const projects = data?.projects || [], all = projects.flatMap((p) => (p.sessions || []).map((s) => [p, s])), names = new Set(all.map(([, s]) => s.name));
    el.querySelector('.oname').innerHTML = `${esc(t('officeBuilding'))}<small>${esc(t('officeRooms', { n: projects.length }))}${esc(t('officeAgents', { n: all.length }))}</small>`;
    for (const [n, a] of agents) if (n !== SEC && !names.has(n)) { log(a, t('officeLogLeave')); agents.delete(n); seats.delete(n); leave(a); }
    const plan = bplan(projects), rebuild = plan.sig !== BL.sig, newcomers = [];
    if (rebuild) { dropLeavers(); const rugs = BL.rugs; BL = plan; B.w = plan.W; B.d = plan.D; rugs.clear(); hoverRoom = null; }
    else for (const r of plan.rooms) { const o = BL.byKey.get(r.key); if (o) o.p = r.p; }
    // desks: each keeps the one it had in its room
    for (const r of BL.rooms) {
      const ss = r.p.sessions || [], cap = r.cols * r.rows, used = new Set();
      for (const s of ss) { const d = seats.get(s.name); if (d != null && d < cap && !used.has(d)) used.add(d); else seats.delete(s.name); }
      for (const s of ss) if (!seats.has(s.name)) { let d = 0; while (used.has(d)) d++; seats.set(s.name, d); used.add(d); }
    }
    if (rebuild) buildBuilding();
    for (const [p, s] of all) {
      let a = agents.get(s.name);
      const leader = !!s.isLeader, look = api.look(s, leader);
      if (a && (a.leader !== leader || a.lookKey !== look.c + look.acc)) { dropAgent(a); agents.delete(s.name); a = null; }
      const born = !a;
      if (!a) { a = newAgent(s, leader); agents.set(s.name, a); a.room = p.key; a.desk = seats.get(s.name); put(a, home(a)); a.want = a.place; a.vis = fresh ? 1 : 0; }
      a.s = s; a.room = p.key; a.desk = seats.get(s.name);
      if (s.state !== 'waiting') a.waitSince = 0;
      a.talkTo = null;
      if (s.activity?.kind === 'talk') a.talkTo = (p.messages || []).find((m) => m.from === s.name && m.at >= (s.activityAt || 0) - 120000)?.to || null;
      if (born && !rebuild) settle(a);
      if (born && !fresh) newcomers.push(a);
      track(a, s, fresh, born);
    }
    secSync();
    if (rebuild) { for (const a of agents.values()) { a.path = []; a.arrive = null; put(a, home(a)); a.want = a.place; } for (const a of agents.values()) settle(a); }
    for (const a of newcomers) enter(a);
    // each room's sign: its name, ❗ when one there asks; how its crew is doing in the tooltip
    for (const r of BL.rooms) {
      const c = r.p.counts || {}, ask = (r.p.sessions || []).some((x) => approvals.has(x.name));
      const html = `<b>${esc(api.projName(r.p))}</b>${ask ? '<span class="ask">❗</span>' : ''}<span class="go">›</span>`;
      const tip = t('officeEnter') + ' · ' + [c.working && '▶ ' + c.working, c.waiting && '○ ' + c.waiting, c.resting && '– ' + c.resting].filter(Boolean).join('  ');
      if (r.chip && r.chip.html !== html + tip) { r.chip.html = html + tip; r.chip.el.innerHTML = html; r.chip.el.title = tip; }
    }
    dirtyPlates = true;
  }
  /* ── the side panel: the agent picked, what just happened, where each kind of work is done ── */
  let selected = null, sideKey = '';
  function select(a) { selected = a.name; sideKey = ''; sideCard(); }
  function talk(a) { select(a); api.open(a.s, true, 'conv'); }
  async function answer(a, ask, how) {
    const ok = await api.decide(ask, how).catch(() => false);
    log(a, ok ? (how === 'allow' ? '✓ ' + t('didAllow').replace(/^✓\s*/, '') : '✕ ' + t('didDeny').replace(/^✕\s*/, '')) : t('failed'));
    sideKey = '';
  }
  const hhmmss = (d) => [d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, '0')).join(':');
  function log(a, text) {
    feedBox.querySelector('.none')?.remove();
    const d = document.createElement('div');
    d.innerHTML = `<time>${hhmmss(new Date())}</time><b>${esc(api.name(a.s))}</b> ${esc(text)}`;
    d.title = d.textContent;
    // only the new line slides in: the page puts the office back on every poll, which would start every line's animation again
    d.className = 'in'; d.addEventListener('animationend', () => d.classList.remove('in'), { once: true });
    feedBox.prepend(d);
    while (feedBox.children.length > 40) feedBox.lastChild.remove();
  }
  function stateOf(a) { return approvals.has(a.name) ? 'asking' : a.s.state; }
  function sideCard() {
    let a = selected && agents.get(selected);
    if (!a) {
      const all = [...agents.values()].filter((x) => !x.sec);
      a = all.find((x) => approvals.has(x.name)) || all.find((x) => x.s.state === 'working' && !x.leader) || all.find((x) => x.leader) || all[0];
    }
    if (!a) { if (sideKey !== '-') { sideKey = '-'; selBox.innerHTML = `<h4>${esc(t('officeSelected'))}</h4><div class="ocard"><div class="role">${esc(t('officePickHint'))}</div></div>`; } return; }
    const s = a.s, ask = approvals.get(a.name), st = stateOf(a);
    const badge = { asking: ['b-ask', '❗ ' + t('asking')], working: ['b-run', '▶ ' + t('working')], waiting: ['b-wait', '○ ' + t('waiting')] }[st] || ['b-rest', '– ' + t('resting')];
    const now = ask ? String(ask.what || ask.code || ask.tool || '').split('\n')[0] : s.state === 'working' && s.activity ? (ICON[s.activity.kind] || '•') + ' ' + api.actText(s.activity) : '-';
    const where = a.path.length ? t('officeWalking') : placeName(a, a.place);
    const ctx = s.context ? Math.min(100, Math.round(s.context / (s.ctxWindow || 1e6) * 100)) : 0;
    const key = JSON.stringify([a.name, st, ask?.id, now, where, ctx, s.today?.total, Math.floor(Date.now() / 30000), api.name(s), s.desc]);
    if (key === sideKey) return;
    sideKey = key;
    const tool = ask && !ask.questions && !ask.plan;
    const rows = [[t('dNow'), now, !!ask], [t('officeWhere'), where]];
    if (s.body?.cm) rows.push([t('officeBody'), s.body.cm + ' cm · ' + s.body.kg + ' kg']);
    if (s.model) rows.push([t('modelLabel'), s.model, true]);
    if (s.startedAt) rows.push([t('dUp'), api.dur(s.startedAt)]);
    if (s.today?.total) rows.push([t('dToday'), api.tokens(s.today.total)]);
    selBox.innerHTML = `<h4>${esc(t('officeSelected'))}</h4><div class="ocard${ask ? ' asking' : ''}">
      <div class="who"><div class="av"></div><div><div class="nm">${esc(api.name(s))}</div>${s.desc ? `<div class="role">${esc(s.desc)}</div>` : a.leader ? `<div class="role">${esc(t('leader'))}</div>` : ''}<span class="badge ${badge[0]}">${esc(badge[1])}</span></div></div>
      <dl>${rows.map(([k, v, m]) => `<dt>${esc(k)}</dt><dd${m ? ' class="m"' : ''} title="${esc(v)}">${esc(v)}</dd>`).join('')}${ctx ? `<dt>${esc(t('officeCtx'))}</dt><dd>${ctx}%<div class="meter"><b style="width:${ctx}%"></b></div></dd>` : ''}</dl>
      <div class="acts">${tool ? `<button type="button" class="yes" data-a="allow">${esc(t('allow'))}</button><button type="button" data-a="deny">${esc(t('deny'))}</button>` : ask ? `<button type="button" class="yes" data-a="open">${esc(t('answer'))}</button>` : ''}<button type="button" data-a="conv">${esc(t('tabConv'))}</button></div></div>`;
    selBox.querySelector('.av').append(api.robot(s, st));
    selBox.querySelector('.who').addEventListener('click', () => api.open(s));
    for (const b of selBox.querySelectorAll('button[data-a]')) b.addEventListener('click', () => {
      const how = b.dataset.a;
      if (how === 'conv') api.open(s, true, 'conv');
      else if (how === 'open') api.open(s);
      else if (ask) { for (const x of selBox.querySelectorAll('.acts button')) x.disabled = true; answer(a, ask, how); }
    });
  }

  // the page hands in the project on every poll
  function update(p, data) {
    const fresh = MODE !== 'room' || !project || project.key !== p.key;
    if (MODE !== 'room') { MODE = 'room'; L.rows = 0; }
    project = p;
    el.querySelector('.oname').innerHTML = `${esc(api.projName(p))}<small>${esc(t('officeAgents', { n: (p.sessions || []).length }))}</small>`;
    if (fresh) { selected = null; sideKey = ''; feedBox.innerHTML = `<div class="none">${esc(t('officeFeedNone'))}</div>`; }
    approvals = new Map(); for (const x of data?.approvals || []) if (x.session && !approvals.has(x.session)) approvals.set(x.session, x);
    const sessions = p.sessions || [], names = new Set(sessions.map((s) => s.name));
    if (fresh) { for (const a of agents.values()) dropAgent(a); agents.clear(); seats.clear(); dropLeavers(); }
    for (const [n, a] of agents) if (n !== SEC && !names.has(n)) { log(a, t('officeLogLeave')); agents.delete(n); seats.delete(n); leave(a); }
    const lead = sessions.find((s) => s.isLeader); leaderName = lead ? lead.name : null;
    const crew = sessions.filter((s) => !s.isLeader);
    // desks: each keeps the one it had; rows grow so that one desk stays free for a new agent
    const rows = Math.max(2, Math.ceil((crew.length + 1) / PER_ROW), leavers.length ? L.rows : 0);   // not smaller while one walks out
    const rebuild = rows !== L.rows;
    if (rebuild) { layout(rows); dropLeavers(); }
    const newcomers = [];
    const used = new Set(); for (const s of crew) { const d = seats.get(s.name); if (d != null && d < rows * PER_ROW && !used.has(d)) used.add(d); else seats.delete(s.name); }
    for (const s of crew) if (!seats.has(s.name)) { let d = 0; while (used.has(d)) d++; seats.set(s.name, d); used.add(d); }
    newSeat = 0; while (used.has(newSeat)) newSeat++;
    if (rebuild) buildRoom();
    for (const s of sessions) {
      let a = agents.get(s.name);
      const leader = !!s.isLeader, look = api.look(s, leader);
      if (a && (a.leader !== leader || a.lookKey !== look.c + look.acc)) { dropAgent(a); agents.delete(s.name); a = null; }
      const born = !a;
      if (!a) { a = newAgent(s, leader); agents.set(s.name, a); a.desk = seats.get(s.name); put(a, home(a)); a.want = a.place; a.vis = fresh ? 1 : 0; }
      a.s = s; a.desk = leader ? -1 : seats.get(s.name);
      if (s.state !== 'waiting') a.waitSince = 0;
      // a message: who it went to (the newest one it sent since this started)
      a.talkTo = null;
      if (s.activity?.kind === 'talk') a.talkTo = (p.messages || []).find((m) => m.from === s.name && m.at >= (s.activityAt || 0) - 120000)?.to || null;
      if (born && !rebuild) settle(a);
      if (born && !fresh) newcomers.push(a);
      track(a, s, fresh, born);
    }
    if (rebuild) { for (const a of agents.values()) { a.path = []; a.arrive = null; put(a, home(a)); a.want = a.place; } for (const a of agents.values()) settle(a); }
    for (const a of newcomers) enter(a);
    secSync();
    dirtyPlates = true;
  }
  // what changed for an agent since the last poll, in the feed
  function track(a, s, fresh, born) {
      const ask = approvals.get(s.name), subs = (s.subagents || []).filter((x) => x.running).length;
      const now = { state: s.state, ask: ask?.id || '', subs };
      if (born && !fresh && !a.prev) log(a, t('officeLogJoin'));
      const was = a.prev;
      if (was && !fresh) {
        if (now.ask && now.ask !== was.ask) log(a, '❗ ' + t('officeLogAsk', { x: ask.questions ? t('questionKind') : ask.plan ? t('planKind') : String(ask.tool || '') }));
        if (now.state !== was.state) {
          if (now.state === 'waiting') log(a, '💤 ' + t('officeLogWait'));
          else if (now.state === 'resting') log(a, '🛋 ' + t('officeLogRest'));
          else if (now.state === 'working') log(a, '▶ ' + (s.activity ? api.actText(s.activity) : t('working')));
        }
        if (subs > was.subs) log(a, '🤖 ' + t('officeLogSubs', { n: subs - was.subs }));
        else if (!subs && was.subs) log(a, '🤖 ' + t('officeLogSubsDone'));
      }
      a.prev = now;
  }

  // its height and build, as the server gives each session (bodyOf): a robot that tall, and that broad for its height —
  // a little more than to scale, so a tall or a heavy one shows. [height, breadth], each times the robot's size
  function shapeOf(a) {
    const b = a.s?.body, key = b ? b.cm + '/' + b.kg : '';
    if (a.shapeKey === key) return a.shape;
    let h = 1, w = 1;
    if (b && b.cm > 0 && b.kg > 0) {
      h = 1 + (b.cm - 172) / 172 * 1.3;                          // 152 cm → 0.85, 192 → 1.15
      w = h * Math.pow(b.kg / (b.cm / 100) ** 2 / 22, 0.6);      // BMI 18 → 0.89 of that, 30 → 1.2
    }
    a.shapeKey = key; a.shape = [h, w];
    return a.shape;
  }
  function scaleRobot(a, v) { const [h, w] = shapeOf(a), k = a.size * Math.max(0.001, v); a.r.root.scale.set(k * w, k * h, k * w); }

  /* ── posing, each frame ── */
  function pose(a, m, t, dt) {
    const r = a.r, T = t + a.phase, k = Math.min(1, dt * 10);
    let face = FACE[m]; if (face === 'working' && (T % 4.3) < 0.13) face = 'blink';
    r.faceMat.map = faceOf(face);
    const toward = m === 'ask' || m === 'pack' ? angOf(TO_VIEWER) : m === 'doze' ? angOf([1, 0.5]) : a.angTo;
    let d = toward - a.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); a.ang += d * Math.min(1, dt * (m === 'walking' || m === 'carry' ? 12 : 5));
    let y = 0, rz = 0, sy = 1, hx = 0, hy = 0, aL = 0, aR = 0, aLz = 0, aRz = 0;
    switch (m) {
      case 'walking': { const s = T * 11; y = Math.abs(Math.sin(s)) * 0.06; rz = Math.sin(s) * 0.07; aL = Math.sin(s) * 0.7; aR = -aL; break; }
      case 'typing': y = Math.sin(T * 3.4) * 0.01; aL = -1.05 + Math.sin(T * 15) * 0.18; aR = -1.05 - Math.sin(T * 15) * 0.18; hx = 0.12 + Math.sin(T * 1.3) * 0.03; break;
      case 'reading': aL = aR = -1.15; aLz = 0.25; aRz = -0.25; hx = 0.32 + Math.sin(T * 1.7) * 0.05; hy = Math.sin(T * 0.7) * 0.12; y = Math.sin(T * 2) * 0.008; break;
      case 'web': hx = -0.12; hy = Math.sin(T * 0.6) * 0.18; y = Math.sin(T * 2.2) * 0.012; aL = -0.15; aR = Math.sin(T * 0.9) > 0.6 ? -1.4 : -0.15; break;
      case 'sip': { const up = (T % 4.5) > 3.1 && (T % 4.5) < 4.1; aR = up ? -2.0 : -0.75; hx = up ? -0.12 : 0.05; y = Math.sin(T * 2.2) * 0.01; break; }
      case 'visit': y = Math.sin(T * 2.6) * 0.012; hx = Math.sin(T * 7) * 0.05; aR = -0.6 + Math.sin(T * 4) * 0.35; aL = -0.1; break;
      case 'doze': case 'sofadoze': sy = 1 + Math.sin(T * 1.7) * 0.025; hx = 0.32 + Math.sin(T * 0.85) * 0.08; hy = m === 'sofadoze' ? 0.25 : 0; rz = m === 'sofadoze' ? 0.12 : 0; break;
      case 'sleep': sy = 1 + Math.sin(T * 1.2) * 0.02; hx = 0.42; rz = 0.2; break;
      case 'idle': y = Math.sin(T * 2) * 0.008; hx = 0.04; hy = Math.sin(T * 0.45) * 0.3; aL = aR = -0.4; break;
      case 'pack': hx = 0.3; aL = aR = -0.9 + Math.sin(T * 7) * 0.12; break;
      case 'carry': { const s = T * 9; y = Math.abs(Math.sin(s)) * 0.04; rz = Math.sin(s) * 0.05; aL = aR = -1.2; break; }
      case 'ask': { const ph = (T * 0.9) % 1; y = ph < 0.3 ? Math.sin(ph / 0.3 * Math.PI) * 0.11 : 0; aL = -2.75 + Math.sin(T * 8) * 0.18; aLz = -0.25; aR = -0.1; break; }
    }
    r.rig.position.y = lerp(r.rig.position.y, y, m === 'walking' || m === 'carry' || m === 'ask' ? 1 : k);
    r.rig.rotation.z = lerp(r.rig.rotation.z, rz, k); r.rig.scale.y = lerp(r.rig.scale.y, sy, k);
    r.head.rotation.x = lerp(r.head.rotation.x, hx, k); r.head.rotation.y = lerp(r.head.rotation.y, hy, k);
    r.armL.rotation.x = lerp(r.armL.rotation.x, aL, k * 1.5); r.armR.rotation.x = lerp(r.armR.rotation.x, aR, k * 1.5);
    r.armL.rotation.z = lerp(r.armL.rotation.z, aLz, k); r.armR.rotation.z = lerp(r.armR.rotation.z, aRz, k);
    r.book.visible = m === 'reading'; r.page.rotation.z = (T % 2.4) > 2.0 ? -Math.sin(((T % 2.4) - 2.0) / 0.4 * Math.PI) * 2.8 : 0;
    r.mug.visible = m === 'sip'; r.mug.rotation.x = -r.armR.rotation.x;
    const zzOn = m === 'doze' || m === 'sofadoze' || m === 'sleep';
    r.zs.forEach((s, i) => { s.visible = zzOn; if (!zzOn) return; const p = ((T / 3) + i * 0.5) % 1; s.position.set(0.28 + p * 0.22, 0.8 + p * 0.4, 0); s.material.opacity = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8; s.scale.setScalar((0.13 + p * 0.1) * (i ? 0.8 : 1)); });
    r.alert.visible = m === 'ask'; if (m === 'ask') { r.alert.position.set(-0.38, 0.95, 0); r.alert.scale.setScalar(0.22 * (1 + 0.15 * Math.max(0, Math.sin(T * 6)))); }
    const st = a.s?.state; r.bulbs.forEach((b) => { b.material.emissiveIntensity = st === 'working' ? 0.35 + 0.3 * Math.sin(T * 5.5) : 0.1; });
    const grey = st === 'resting' ? 0.75 : 0; r.mb.color.copy(r.base[0]).lerp(GREY, grey); r.md.color.copy(r.base[1]).lerp(GREY, grey);
    const hot = hovered && hovered.split('#')[0] === a.name ? 0.18 : 0; r.mb.emissive.set('#3a63d8').multiplyScalar(hot); r.md.emissive.set('#3a63d8').multiplyScalar(hot);
    skinOn(a, r, m === 'ask' ? 'asking' : st || 'working', hot);
  }
  // the person's own skin: its picture stands where the robot was, facing the camera; the robot's pose still moves it
  const skinTex = new Map();
  function skinTexture(src) {
    let tx = skinTex.get(src);
    if (!tx) {
      if (skinTex.size > 60) { for (const x of skinTex.values()) x.dispose(); skinTex.clear(); }
      tx = new THREE.TextureLoader().load(src); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = maxAniso;
      skinTex.set(src, tx);
    }
    return tx;
  }
  function skinOn(a, r, st, hot) {
    const src = api.skin?.(a.s, st) || '';
    if (!src) { if (r.skin) { r.skin.visible = false; r.rig.visible = true; } return; }
    if (!r.skin) {
      r.skin = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.05 }));
      r.skin.center.set(0.5, 0); r.skin.scale.set(1.05, 1.05, 1); r.skin.userData.agent = a.name; r.skin.userData.skin = 1;
      r.root.add(r.skin);
      const d = r.dispose; r.dispose = () => { r.skin.material.dispose(); d(); };
    }
    const tx = skinTexture(src);
    if (r.skin.material.map !== tx) { r.skin.material.map = tx; r.skin.material.needsUpdate = true; }
    r.skin.visible = true; r.rig.visible = false;
    r.skin.position.y = r.rig.position.y; r.skin.material.rotation = -r.rig.rotation.z;
    r.skin.material.color.setScalar(st === 'resting' ? 0.55 : 1 + hot);
  }
  // an agent's running subagents: small ones by its desk (in the office, and in its room of the building)
  function minis(a, t, dt) {
    const bld = a.place === 'bdesk', room = bld && BL.byKey.get(a.room);
    const n = (a.place === 'desk' || a.place === 'lead' || room) && !a.path.length ? Math.min(3, (a.s.subagents || []).filter((x) => x.running).length) : 0;
    while (a.minis.length < n) { const i = a.minis.length, r = makeRobot(a.name + '#' + i, a.look); a.minis.push({ r, vis: 0, phase: Math.random() * 10 }); }
    // past the desk's far end, in the gap before the next desk of the row
    // (where they were, while they fade once it has left the desk)
    const d = a.miniAt = (room ? (() => { const q = bdeskOf(room, a.desk); return { x: q.top.x + q.top.w + 0.35, y: q.Y }; })()
      : a.place === 'lead' ? { x: LEAD.top.x + LEAD.top.w + 0.0, y: LEAD.top.y } : a.place === 'desk' ? (() => { const q = deskOf(a.desk); return { x: q.top.x + q.top.w + 0.28, y: q.Y + 0.0 }; })() : null) || a.miniAt;
    a.minis.forEach((m, i) => {
      const on = i < n; m.vis += ((on ? 1 : 0) - m.vis) * Math.min(1, dt * 6);
      if (!d) { m.vis = 0; m.r.root.visible = false; return; }
      const x = d.x - (a.leader && !room ? 0.45 : 0), y = d.y + 0.05 + i * 0.5;
      const R = m.r.root; R.position.set(x, 0, y); R.rotation.y = angOf([-0.6, i % 2 ? -0.4 : 0.4]); R.scale.setScalar(0.62 * Math.max(0.001, m.vis)); R.visible = m.vis > 0.02;
      const T = t + m.phase; m.r.rig.position.y = Math.abs(Math.sin(T * 6)) * 0.03; m.r.armL.rotation.x = -1 + Math.sin(T * 14) * 0.2; m.r.armR.rotation.x = -1 - Math.sin(T * 14) * 0.2;
      m.r.faceMat.map = faceOf((T % 3.7) < 0.12 ? 'blink' : 'working');
    });
    while (a.minis.length > n && a.minis.at(-1).vis < 0.02) a.minis.pop().r.dispose();
  }

  /* ── the labels ── */
  const PAD = 6;
  function chipFor(a, m) {
    const s = a.s, ask = approvals.get(a.name), nm = esc(api.name(s));
    if (a.sec && !ask) {
      const to = secTarget() && agents.get(secTarget()), act = a.info?.act;
      if (to && (m === 'walking' || m === 'visit')) return ['act', `<b>${nm}</b>→ ${esc(api.name(to.s))}${act?.label ? ' · ' + esc(act.label) : ''}`];
      if (s.state === 'working') return ['act', `<b>${nm}</b>✎ ${esc(act && Date.now() - act.at < 60000 && act.label ? act.label : t('working'))}`];
      return m === 'walking' ? ['act dim', `<b>${nm}</b>🚶`] : ['act hide', ''];
    }
    if (ask) {
      const kind = ask.questions ? t('questionKind') : ask.plan ? t('planKind') : t('askTitle');
      const what = String(ask.what || ask.code || ask.tool || '').split('\n')[0];
      const tool = !ask.questions && !ask.plan;
      return ['askb', `<div class="h"><span class="tag">${esc(kind)}</span>${nm}${ask.tool ? ' · ' + esc(ask.tool) : ''}</div>${what ? `<code>${esc(what)}</code>` : ''}${tool ? `<div class="b"><button type="button" class="yes" data-a="allow">${esc(t('allow'))}</button><button type="button" data-a="deny">${esc(t('deny'))}</button></div>` : `<div class="go">${esc(t('officeAnswer'))}</div>`}`];
    }
    if (a.entering && m === 'carry') return ['act dim', `<b>${nm}</b>📦 ${esc(t('officeArriving'))}`];
    if (s.state === 'working' && s.activity) return ['act', `<b>${nm}</b>${ICON[s.activity.kind] || '•'} ${esc(api.actText(s.activity))}`];
    if (s.state === 'working') return ['act', `<b>${nm}</b>${esc(t('working'))}`];
    if (s.state === 'waiting' && m !== 'walking') return ['act dim', `<b>${nm}</b>💤 ${esc(t('waiting'))}`];
    if (m === 'walking') return ['act dim', `<b>${nm}</b>🚶`];
    return ['act dim', `<b>${nm}</b>`];   // resting: its name, now the desks carry none
  }
  // the desks carry no names (the robots' own labels say who and what); only the free one, + New seat, is marked
  function plates() {
    for (const [i, p] of plateOf) {
      const free = i === newSeat && ![...agents.values()].some((x) => !x.leader && x.desk === i);
      const cls = free ? 'plate new' : 'plate hide', html = free ? '+ ' + esc(t('officeNewSeat')) : '';
      if (p.html !== cls + html) { p.html = cls + html; p.el.className = cls; p.el.innerHTML = html; }
    }
  }
  function screens() {
    const RUN = new THREE.Color('#5b83ff'), WAIT = new THREE.Color('#f0b429'), OFF = new THREE.Color('#1f232c'), LED = new THREE.Color('#59606e');
    for (const sc of deskScreens) {
      const a = sc.find?.();
      const here = a && a.place === home(a) && !a.path.length;
      const ask = a && approvals.has(a.name), on = here && (a.s.state === 'working' || ask), col = ask ? WAIT : RUN;
      sc.scrMat.color.copy(on ? col : OFF).multiplyScalar(on ? 1 + 0.25 * day.n : 1);
      sc.glowMat.color.copy(col); sc.glowMat.opacity = on ? 0.35 + 0.2 * day.n : 0;
      sc.ledMat.color.copy(on ? col : LED);
      sc.mugMat.color.set(a ? PALETTE[a.look.c][0] : '#e6e2da');
    }
    for (const { c, find } of chairsOf) { const a = find(); c.userData.mat?.color.set(a ? PALETTE[a.look.c][0] : C('chair')); }
  }
  function hudRects() { const w = stage.getBoundingClientRect(); return [...stage.querySelectorAll('.ohud,.oslot>*,.ohint')].map((e) => { const r = e.getBoundingClientRect(); return { l: r.left - w.left, t: r.top - w.top, w: r.width, h: r.height }; }); }
  function layoutChips() {
    const items = [];
    const add = (e, ax, ay, anchor, prio, mode) => {
      if (e.classList.contains('hide')) return;
      const key = e.innerHTML + e.className;
      if (e._key !== key) { e._key = key; e.style.transform = 'translate(-9999px,0)'; e._w = e.offsetWidth; e._h = e.offsetHeight; }
      items.push({ e, ax, ay, anchor, prio, mode, w: e._w, h: e._h });
    };
    for (const a of [...agents.values(), ...leavers]) {
      if (a.chip.classList.contains('hide') || a.vis < 0.5) continue;
      const top = a.lift + (0.86 + (a.look.acc === 'crown' || a.look.acc === 'twin' ? 0.08 : 0)) * a.size * shapeOf(a)[0];
      const [sx, sy] = toScreen(a.pos[0], top + 0.06, a.pos[1]);
      const ask = a.chip.className === 'askb';
      add(a.chip, sx, sy - (ask ? 12 : 2), ask ? 'askb' : 'bottom', ask ? 0 : 2, 'up');
    }
    for (const s of statics) { const [sx, sy] = toScreen(...s.at); add(s.el, sx, sy, s.anchor, s.prio, s.anchor === 'top' ? 'down' : s.anchor === 'center-hide' ? 'hide' : 'up'); }
    items.sort((p, q) => p.prio - q.prio);
    const placed = hudRects(), hit = (l, tp, w, h) => placed.find((p) => l < p.l + p.w + 3 && l + w + 3 > p.l && tp < p.t + p.h + 2 && tp + h + 2 > p.t);
    const clampL = (l, w) => Math.max(PAD, Math.min(VW - w - PAD, l)), clampT = (tp, h) => Math.max(PAD, Math.min(VH - h - PAD, tp));
    for (const it of items) {
      let l = it.anchor === 'askb' ? it.ax - it.w * 0.2 : it.ax - it.w / 2;
      let tp = it.anchor === 'top' ? it.ay : it.anchor.startsWith('center') ? it.ay - it.h / 2 : it.ay - it.h;
      l = clampL(l, it.w); tp = clampT(tp, it.h);
      if (it.mode !== 'hide') for (let n = 0; n < 14; n++) {
        const o = hit(l, tp, it.w, it.h); if (!o) break;
        // slide up over it (down for the name plates); sideways when the edge stops it
        const nt = it.mode === 'down' ? o.t + o.h + 3 : o.t - it.h - 3;
        if (nt < PAD || nt > VH - it.h - PAD) l = clampL(it.ax < o.l + o.w / 2 ? o.l - it.w - 4 : o.l + o.w + 4, it.w); else tp = nt;
      }
      // a label with nowhere to go, or whose place is out of view, steps aside instead of covering something
      const off = it.ax < -20 || it.ax > VW + 20 || it.ay < -20 || it.ay > VH + 40;
      const stuck = (it.prio >= 3 || it.mode === 'hide') && !!hit(l, tp, it.w, it.h);
      it.e.style.opacity = off || stuck ? 0 : 1; it.e.style.pointerEvents = off || stuck ? 'none' : '';
      it.e.style.transform = `translate(${Math.round(l)}px,${Math.round(tp)}px)`;
      if (off || stuck) continue;
      placed.push({ l, t: tp, w: it.w, h: it.h });
      it.e.style.setProperty('--ax', Math.max(12, Math.min(it.w - 12, it.ax - l)) + 'px');
    }
  }

  /* ── the time of day ── */
  // the sun comes in low from the front left in the morning, high at noon, low from the right at the sunset; the moon stays put
  function sunAt() {
    const up = Math.min(1, Math.max(-1, (day.h - 12.5) / 6.5)), t = day.n > 0.7 ? 0.35 : up;
    sun.position.set(B.w / 2 + 8 + 6 * t, 16 - 7 * Math.abs(t), B.d / 2 + 11 - 5 * t); sun.target.position.set(B.w / 2, 0, B.d / 2);
  }
  function shadowFit() {
    const half = Math.max(15, Math.max(B.w, B.d) / 2 + 7.5);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 70 + Math.max(B.w, B.d) }); sun.shadow.camera.updateProjectionMatrix();
  }
  function applyTheme() {
    day = dayAt(hourNow()); theme = day.n > 0.5 ? 'dark' : 'light';
    for (const [m, key] of themed) m.color.set(key === 'cap' && wx.snow ? '#f2f5f9' : C(key));
    const dim = decoKind !== 'none' ? 1 - 0.32 * nightF() : 1;   // decorated, the room a little darker at night, so its lights carry it
    hemi.intensity = hemiBase = day.hemi[0] * (0.8 + 0.2 * wx.sun) * dim; hemi.color.set(day.hemi[1]); hemi.groundColor.set(day.hemi[2]); sun.intensity = day.sun[0] * wx.sun * dim; sun.color.set(wx.grey > 0.5 ? mixC(day.sun[1], '#dfe6f0', 0.5) : day.sun[1]); scene.environmentIntensity = day.env * dim;
    sunAt();
    scene.traverse((o) => { if (o.material?.userData?.beam) { o.material.opacity = day.beam[0] * wx.beam; o.material.color.set(day.beam[1]); } });
    const amt = wxAmt(), dense = amt > 1 ? 1.7 : 1;
    rainTex.repeat.set(dense, 0.5 * dense); snowTex.repeat.set(dense, dense);
    wxMat.map = wx.snow ? snowTex : rainTex; wxMat.opacity = (wx.snow ? 0.95 : Math.min(1, 0.55 + 0.3 * (wx.rain || 0))) * Math.min(1, 0.3 + 0.7 * amt); wxMat.needsUpdate = true;
    for (const m of wxPlanes) m.visible = !!(wx.rain || wx.snow);
    for (const m of skyMats) m.color.setScalar(1);
    rainLines.material.color.set(mixC('#7d8ba5', '#a6b5d4', day.n));
    scene.fog = wx.fog ? new THREE.Fog(mixC('#e6e9ee', '#2a2e37', day.n), 62, 112) : null;
    if (wxShown !== wx) { wxShown = wx; wxField(); }
    skyDraw(skyTex.image.getContext('2d'), 512, 256); skyTex.needsUpdate = true;
    bgDraw(bgTex.image.getContext('2d'), 512, 512); bgTex.needsUpdate = true;
  }
  setInterval(() => { if (el.isConnected && !document.hidden) { if (Date.now() - wxAt > 10 * 60000) wxFetch(); else applyTheme(); } }, 60000);

  /* ── the frame: only while the office is on the page and shown ── */
  let last = performance.now(), running = false, lastPlates = 0;
  // The demo recorder (tools/reel/office.html) steers the office with an 'office-demo' event: { sky: true } reads the
  // hour and the weather again at once (it changes ?officeHour / ?officeWeather), { look: an agent's name, a place —
  // 'lib', 'door', 'clock', 'reception' — or null for the whole office, zoom, ms } eases the view there.
  let glide = null;
  addEventListener('office-demo', (e) => {
    const d = e.detail || {};
    if (d.sky) wxFetch();
    if (!('look' in d)) return;
    const a = d.look && agents.get(d.look);
    const spot = a ? [a.pos[0], 0.9, a.pos[1]] : MODE === 'room' ? { lib: [0.3, 1.2, (LIB[0][1] + LIB[LIB.length - 1][1]) / 2], door: [GX - 0.2, 1.1, S(7.9)], clock: [15, 2, 0], reception: [16.2, 0.8, S(5.9)] }[d.look] : null;
    let to = { x: 0, y: 0 };
    if (spot) { const [sx, sy] = toScreen(...spot); to = { x: pan.x + (sx / VW - 0.5) * fit.fw / zoom, y: pan.y + (0.5 - sy / VH) * fit.fh / zoom }; }
    glide = { t0: performance.now(), ms: d.ms || 1200, z0: zoom, z1: spot ? d.zoom || 2 : d.zoom || 1, p0: { x: pan.x, y: pan.y }, p1: to };
  });
  function glideStep(now) {
    const g = glide, k = Math.min(1, (now - g.t0) / g.ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    zoom = g.z0 * Math.pow(g.z1 / g.z0, e); pan.x = g.p0.x + (g.p1.x - g.p0.x) * e; pan.y = g.p0.y + (g.p1.y - g.p0.y) * e; applyCamera();
    if (k >= 1) glide = null;
  }
  function walk(a, dt) {
    if (!a.path.length) return;
    const [tx, ty] = a.path[0], dx = tx - a.pos[0], dy = ty - a.pos[1], d = Math.hypot(dx, dy), step = SPEED * dt;
    if (d > 0.001) a.angTo = Math.atan2(dx, dy);
    if (d <= step) { a.pos = [tx, ty]; a.path.shift(); if (!a.path.length && a.arrive) { const f = a.arrive; a.arrive = null; f(); } }
    else a.pos = [a.pos[0] + dx / d * step, a.pos[1] + dy / d * step];
  }
  function frame(now) {
    if (!el.isConnected || document.hidden) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
    const sec = Math.floor(Date.now() / 1000); if (sec !== clockSec) { clockSec = sec; const d = new Date(), h = clockHour(); d.setHours(Math.floor(h), Math.floor(h % 1 * 60)); drawClock(d); }
    if (glide) glideStep(now);
    wxStep(dt, t); decoStep(t);
    if (wx.rain) { rainTex.offset.y += dt * 2.4 * wx.rain; rainTex.offset.x += dt * 0.5; }
    if (wx.snow) { snowTex.offset.y += dt * 0.22; snowTex.offset.x = Math.sin(t * 0.7) * 0.06; }
    if (wx.flash) {
      if (now > flashNext) { flashAt = now; flashNext = now + 6000 + Math.random() * 12000; }
      const f = now - flashAt < 90 || (now - flashAt > 170 && now - flashAt < 240) ? 2.6 : 1;
      for (const m of skyMats) m.color.setScalar(f);
      hemi.intensity = hemiBase * (f > 1 ? 2.3 : 1);   // the whole room lit for a moment
    }
    // where each one wants to be; a move waits a moment, so a quick look at a file does not send it across the room
    const taken = claims();
    for (const a of agents.values()) {
      const w = wanted(a, taken, Date.now());
      if (w !== a.want) { if (taken.get(a.want) === a && a.want !== a.place) taken.delete(a.want); a.want = w; a.wantSince = now; taken.set(w, a); }
      const urgent = approvals.has(a.name) || a.sec;
      if (a.want !== a.place && !a.path.length && (urgent || (now - a.wantSince > 2500 && now - a.arrivedAt > 3500))) { if (taken.get(a.place) === a) taken.delete(a.place); go(a, a.want); }
      walk(a, dt);
      a.lift += (a.liftTo - a.lift) * Math.min(1, dt * 9);
      a.vis += ((a.entering && a.path.length ? pastDoor(a) : 1) - a.vis) * Math.min(1, dt * 6);
      const R = a.r.root; R.position.set(a.pos[0], a.lift, a.pos[1]); R.rotation.y = a.ang; scaleRobot(a, a.vis);
      const m = modeAt(a); a.mode = m;
      pose(a, m, t, dt); minis(a, t, dt);
      if (a.entering && !a.path.length) {
        const e = a.entering; e.at ??= now; const k = 1 - (now - e.at) / 700;
        e.box.scale.setScalar(Math.max(0.001, k)); if (k <= 0) { e.box.removeFromParent(); a.entering = null; }
      }
      const [cls, html] = chipFor(a, m);
      if (a.chipKey !== cls + html) { a.chipKey = cls + html; a.chip.className = cls; a.chip.innerHTML = html; }
    }
    // the ones leaving: a moment to pack, then out of the door, smaller past it until gone
    for (let i = leavers.length - 1; i >= 0; i--) {
      const a = leavers[i], age = now - a.leaving.t0, packing = age < 1500;
      if (!packing) walk(a, dt);
      a.lift += (a.liftTo - a.lift) * Math.min(1, dt * 9);
      const to = !a.leaving.door ? (packing ? 1 : 0) : a.path.length ? pastDoor(a) : 0;
      a.vis += (to - a.vis) * Math.min(1, dt * 6);
      a.leaving.box.scale.setScalar(Math.max(0.001, Math.min(1, (age - 300) / 500)));
      const R = a.r.root; R.position.set(a.pos[0], a.lift, a.pos[1]); R.rotation.y = a.ang; scaleRobot(a, a.vis);
      pose(a, packing ? 'pack' : a.path.length ? 'carry' : 'idle', t, dt);
      if ((!packing && a.vis < 0.02) || age > 30000) { dropAgent(a); leavers.splice(i, 1); }
    }
    const sel = (hovered && agents.get(hovered.split('#')[0])) || (selected && agents.get(selected));
    ring.visible = !!sel; if (sel) { ring.position.set(sel.pos[0], 0.05, sel.pos[1]); ring.scale.setScalar(sel.size * shapeOf(sel)[1] * (1 + 0.06 * Math.sin(t * 4))); ring.material.opacity = 0.55 + 0.25 * Math.sin(t * 4); }
    if (dirtyPlates || now - lastPlates > 500) { dirtyPlates = false; lastPlates = now; secSync(); plates(); screens(); sideCard(); }
    composer.render(dt);
    layoutChips();
    requestAnimationFrame(frame);
  }
  // the page puts the office back in after this is called, so the first frame looks again
  function wake() { if (running) return; running = true; last = performance.now(); requestAnimationFrame((now) => { if (el.isConnected) resize(); frame(now); }); }
  document.addEventListener('visibilitychange', wake);

  applyTheme(); wxFetch();
  return {
    el,
    slot,   // the page's own buttons, at the top right of the room
    update(p, data) { if (p) update(p, data); else building(data); wake(); },   // no project: the building
    wake,
  };
}
