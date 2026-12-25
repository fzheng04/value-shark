// Stand-in pictures drawn as SVG paths, for sample data only.
// The real app shows the photo that comes with each story.
import type { Shape, TeamCode } from '../api/types'

const G = 'var(--vs-ground)', R = 'var(--vs-rings)', M = 'var(--vs-muted)', I = 'var(--vs-ink)', S = 'var(--vs-signal)';
// Two shades that only the placeholder pictures use. Not part of the design system.
const D = '#3d5159';
const D2 = '#5f757c';
const P = (d: string, f?: string, s?: string, w?: number, t?: string): Shape => ({ d, f: f || 'none', s: s || 'none', w: w || 0, t: t || '' });
const box = (x: number, y: number, w: number, h: number) => 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'z';
const cir = (x: number, y: number, r: number) => 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0z';
const HAIR = [
  'M24 34C22 14 58 14 56 34C52 24 28 24 24 34z', 'M23 38C16 8 64 8 57 38C56 24 24 24 23 38z',
  'M24 32C24 12 60 8 57 34C50 22 36 28 24 32z', 'M25 27C30 14 50 14 55 27z',
  'M22 46C14 6 66 6 58 46C60 22 20 22 22 46z', 'M24 30C26 12 54 12 56 30L55 26H25z',
  'M24 34C20 10 46 6 57 26C48 20 32 22 24 34z', 'M26 25C32 17 48 17 54 25z'];
const face = (k: number, t?: string): Shape[] => [
  P('M6 80C6 62 22 58 32 55H48C58 58 74 62 74 80z', I, '', 0, t), P('M31 55C33 66 47 66 49 55V46H31z', k % 2 ? D2 : M, '', 0, t),
  P('M25 32C25 18 55 18 55 32C55 46 48 55 40 55C32 55 25 46 25 32z', k % 2 ? D2 : M, '', 0, t),
  P(HAIR[k % 8], G, '', 0, t), ...(k % 3 === 1 ? [P('M28 43C30 55 50 55 52 43C50 49 46 47 40 47C34 47 30 49 28 43z', G, '', 0, t)] : []),
  ...(k % 4 === 2 ? [P('M25 27C32 22 48 22 55 27V31C48 26 32 26 25 31z', S, '', 0, t)] : [])];
const hoop = (x: number, y: number) => [P(box(x - 46, y - 58, 92, 62), R, I, 3), P(box(x - 17, y - 28, 34, 24), '', I, 2), P('M' + (x - 22) + ' ' + y + 'h44', '', S, 4), P('M' + (x - 20) + ' ' + (y + 2) + 'l7 32h26l7 -32M' + (x - 10) + ' ' + (y + 2) + 'l14 32M' + (x + 10) + ' ' + (y + 2) + 'l-14 32M' + (x - 16) + ' ' + (y + 16) + 'h32', '', M, 1.5)];
const floor = [P(box(0, 128, 320, 52), D), P('M0 128h320M60 180l40 -52M260 180l-40 -52M0 156h320', '', M, 1)];
const chair = (x: number, on?: boolean) => [P(box(x, 78, 40, 34), on ? G : D, on ? S : M, 2), P(box(x - 2, 114, 44, 9), on ? S : M), P('M' + (x + 4) + ' 123v26M' + (x + 36) + ' 123v26', '', M, 3)];
const portrait = (k: number, shift: number) => [P(box(0, 0, 320, 180), R), P(cir(160 + shift, 96, 104), k % 2 ? M : D), P(cir(160 + shift, 96, 74), '', k % 2 ? R : M, 1), ...face(k, 'translate(' + (70 + shift) + ' 4) scale(2.25)')];
const ball = (x: number, y: number, r: number) => [P(cir(x, y, r), M), P('M' + (x - r) + ' ' + y + 'h' + 2 * r + 'M' + x + ' ' + (y - r) + 'v' + 2 * r + 'M' + (x - r * 0.72) + ' ' + (y - r * 0.7) + 'q' + r * 0.7 + ' ' + r * 0.7 + ' 0 ' + r * 1.4 + 'M' + (x + r * 0.72) + ' ' + (y - r * 0.7) + 'q' + -r * 0.7 + ' ' + r * 0.7 + ' 0 ' + r * 1.4, '', G, 3)];
export const ART = {
  bench: [P('M118 0h60l46 128h-152z', D), ...floor, ...[14, 66, 176, 228, 280].flatMap((x) => chair(x)), ...chair(121, true), P('M129 72l7 -8h4c1 6 7 6 8 0h4l7 8l-5 7v32h-20v-32z', I), P(cir(144, 94, 5), '', G, 2)],
  hurt: portrait(4, 40), back: portrait(7, -36), top: portrait(0, 0),
  empty: [P(box(0, 0, 320, 180), D), P(box(16, 16, 288, 148), R, M, 2), P('M160 16v148', '', M, 2), P(cir(160, 90, 26), '', M, 2), P('M16 58h62v64h-62M304 58h-62v64h62M16 30h30a60 60 0 0 1 0 120h-30M304 30h-30a60 60 0 0 0 0 120h30', '', M, 2), P(cir(262, 90, 7), S)],
  ball: [...floor, P('M96 150a52 8 0 1 0 104 0a52 8 0 1 0 -104 0z', G), ...ball(148, 100, 50)],
  hoop: [P('M0 0h320v180h-320z', R), P('M160 40L20 180h280z', D), ...hoop(160, 88), ...ball(222, 44, 17)],
  arena: [P(box(0, 0, 320, 180), R), P('M0 40Q160 92 320 40V74Q160 122 0 74z', D), P('M0 84Q160 128 320 84V108Q160 146 0 108z', D), P('M40 0l26 60M110 0l8 74M210 0l-8 74M280 0l-26 60', '', M, 1), P(box(118, 14, 84, 34), G, I, 2), P('M132 31h20M168 31h20', '', S, 4), P('M70 180L104 132H216L250 180z', M), P('M160 132v48M88 156h146', '', R, 2)],
  road: [P(box(0, 0, 320, 180), R), P(cir(232, 62, 24), I), P('M0 118L60 58L104 98L150 44L214 112L262 82L320 120V180H0z', D), P('M130 180L156 110H168L210 180z', G), P('M163 118v10M165 138v12M168 162v16', '', S, 3)],
  board: [P(box(0, 0, 320, 180), D), P(box(28, 18, 264, 144), G, M, 3), P('M110 18v62h100v-62M110 80a50 40 0 0 0 100 0', '', R, 3), P('M66 112l14 14M80 112l-14 14M232 104l14 14M246 104l-14 14M150 122l14 14M164 122l-14 14', '', I, 4), P(cir(92, 60, 9), '', M, 3), P(cir(236, 54, 9), '', M, 3), P('M86 112C112 88 120 78 146 60M146 60l-13 2M146 60l-5 12', '', S, 3)],
};
export const LOGO: Record<TeamCode, Shape[]> = {
  FOG: [P(cir(16, 16, 15), R, M, 1.5), P('M6 12q5 -4 10 0t10 0M6 17q5 -4 10 0t10 0M6 22q5 -4 10 0t10 0', '', I, 2)],
  GRV: [P(cir(16, 16, 15), I), P('M16 5l8 13h-5v8h-6v-8h-5z', G)],
  SUM: [P('M16 1L31 28H1z', I), P('M16 1l6 11l-4 -2l-2 4l-3 -4l-3 2z', S), P('M16 17l6 11h-12z', G)],
  HBR: [P(box(1, 1, 30, 30), R, I, 1.5), P(cir(16, 8, 2.5), '', I, 2), P('M16 11v15M11 14h10M7 19q1 7 9 7t9 -7', '', I, 2.2)],
  PIN: [P('M10 4l8 22h-16z', M), P('M21 7l9 21h-18z', I), P('M21 28v3M10 26v5', '', M, 2)],
  MSA: [P(cir(16, 16, 15), M), P('M4 24L9 13H23L28 24z', G), P('M9 13H23L24.5 16.5H7.5z', I)],
  RDG: [P('M16 1L30 7V18Q29 27 16 31Q3 27 2 18V7z', R, I, 1.5), P('M5 20l6 -8l4 5l5 -9l7 12', '', S, 2.4)],
  TDE: [P(cir(16, 16, 15), R, S, 1.5), P('M4 21C8 7 21 6 23 15C18 11 15 16 19 20C22 22 26 21 28 19C24 29 8 29 4 21z', I)],
  DLT: [P('M16 2L31 29H1z', '', I, 3), P('M16 13l7 12h-14z', M)],
  QRY: [P('M9 3h14l8 13l-8 13h-14l-8 -13z', I), P('M12 9h8l4 7l-4 7h-8l-4 -7z', G)],
};

export const portraitFace = (look: number): Shape[] => [P(box(0, 0, 80, 80), R), ...face(look)]
