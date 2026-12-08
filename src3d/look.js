/* Bảng màu và hình dáng dùng chung với cảnh Canvas (scene.js): mỗi đại cảnh giới một bộ màu trời, vầng sáng, núi, mây, đạo bào. */
export const LOOK = [
  {sky: ['#081621', '#12303f', '#2d6468'], disc: {t: 'moon', col: '#e9e5cf', glow: '#cfe6d8'}, stars: 34, m: ['#2a5f7a', '#1f6f6a'], cloud: '#9fc8c2', glow: '#8fe0c0',
    robe: ['#7fa2b1', '#48677a'], coat: null, trim: '#e3e6d6', sash: '#2f4c5a', ribbon: '#c9402b', amb: {t: 'dot', col: '#d9f08a', n: 9}, swords: 0},
  {sky: ['#071c1f', '#154241', '#4f9a80'], disc: {t: 'moon', col: '#eef0d2', glow: '#bfeccd'}, stars: 18, m: ['#2f7f86', '#23806a'], cloud: '#a8dcc0', glow: '#a6efb9',
    robe: ['#5db597', '#2f7460'], coat: null, trim: '#f0ead0', sash: '#1d463b', ribbon: '#c9402b', amb: {t: 'leaf', col: '#7fcf8f', n: 8}, swords: 1},
  {sky: ['#191a2e', '#6a3f3c', '#eaa64a'], disc: {t: 'sun', col: '#ffe2a0', glow: '#ffc76b'}, stars: 0, m: ['#2e5e8c', '#2a7a6a'], cloud: '#f3c98e', glow: '#ffd46b',
    robe: ['#f6f0e2', '#c2bba6'], coat: null, trim: '#d9b45a', sash: '#a8352a', ribbon: '#c9402b', amb: {t: 'dot', col: '#ffd98a', n: 12, rise: true}, swords: 3},
  {sky: ['#0a1f4a', '#2a5fa3', '#a9d3e8'], disc: {t: 'sun', col: '#ffffff', glow: '#bfe2ff'}, stars: 0, m: ['#3b7fc0', '#2f8f86'], cloud: '#eaf4fb', glow: '#9fd8ff',
    robe: ['#f1f6fa', '#b3c4d2'], coat: ['#4a8ad0', '#284f88'], trim: '#ecd492', sash: '#284f88', ribbon: '#ecd492', amb: {t: 'dot', col: '#ffffff', n: 10}, swords: 5, crane: 'rgba(24,40,62,.75)'},
  {sky: ['#0b0820', '#2a1f58', '#6a4f9a'], disc: {t: 'moon', col: '#e2d8ff', glow: '#c3a6ff'}, stars: 90, m: ['#34479a', '#2a6f86'], cloud: '#b8a6e0', glow: '#c3a6ff',
    robe: ['#ece4fb', '#aa9dd2'], coat: ['#6446b4', '#35226e'], trim: '#e6d2ff', sash: '#35226e', ribbon: '#e6d2ff', amb: {t: 'star', col: '#ffffff', n: 10}, swords: 7},
  {sky: ['#020409', '#0b1528', '#1f3d5c'], disc: {t: 'eclipse', col: '#04060a', glow: '#8fd4ff'}, stars: 140, m: ['#1f3f6f', '#1c5f6a'], cloud: '#5f86a8', glow: '#7fd0ff',
    robe: ['#3a4c6e', '#18223a'], coat: ['#141c30', '#070b14'], trim: '#a9c6e8', sash: '#a9c6e8', ribbon: '#a9c6e8', amb: {t: 'star', col: '#bfe6ff', n: 14}, swords: 7},
  {sky: ['#1c0a12', '#70261f', '#e88a3e'], disc: {t: 'sun', col: '#ffb37a', glow: '#ff8f5a'}, stars: 0, m: ['#3a4f8c', '#2f7a66'], cloud: '#f0a878', glow: '#ffb066',
    robe: ['#f6e8d0', '#c4b08c'], coat: ['#b23a2d', '#6c1d16'], trim: '#e8c06a', sash: '#6c1d16', ribbon: '#e8c06a', amb: {t: 'leaf', col: '#e8683a', n: 9}, swords: 9},
  {sky: ['#18262f', '#5f8088', '#f1e4aa'], disc: {t: 'sun', col: '#fffbe0', glow: '#fff0a0', rays: true}, stars: 0, m: ['#3f86b8', '#35957a'], cloud: '#fbf3d0', glow: '#fff0a0',
    robe: ['#fffaec', '#d8cba0'], coat: ['#eedfa8', '#b99f55'], trim: '#f0d070', sash: '#b8371f', ribbon: '#f0d070', amb: {t: 'leaf', col: '#ffe9a8', n: 10}, swords: 9, crane: 'rgba(40,52,60,.7)'},
  {sky: ['#05070b', '#161b26', '#343c4e'], disc: {t: 'vortex', col: '#3a3f58', glow: '#b9c8ff'}, stars: 0, m: ['#26384f', '#21504f'], cloud: '#56607a', glow: '#b9c8ff',
    robe: ['#e4e9f5', '#9ca5ba'], coat: ['#414b68', '#1f2638'], trim: '#b9c8ff', sash: '#1f2638', ribbon: '#b9c8ff', amb: {t: 'streak', col: '#aab8d8', n: 22}, swords: 9},
  {sky: ['#0b2c3c', '#3f9fa0', '#dff5e4'], disc: {t: 'sun', col: '#ffffff', glow: '#d8fff0', rays: true}, stars: 30, m: ['#4f9fd8', '#3fb89a'], cloud: '#ffffff', glow: '#d0fff0',
    robe: ['#ffffff', '#cfe9df'], coat: ['#f6fdf8', '#b6dccb'], trim: '#ffe29a', sash: '#ffcf7a', ribbon: '#ff9f9f', amb: {t: 'leaf', col: '#ffc9d6', n: 12}, swords: 9, crane: 'rgba(30,60,70,.7)'}];
/* Màu yêu khí theo vùng lịch luyện */
export const ZCOL = ['#9fe08a', '#b9a6e8', '#9fd0ff', '#ffb066', '#ff7a6a', '#bfeaff', '#b6f0a0', '#c59cf0', '#e8c06a', '#6fe0d0', '#ff8fd0'];
/* Dáng yêu thú, vẽ trong hộp 100×70, quay mặt sang phải */
export const CRE = {
  b: 'M10 40C8 32 20 25 33 26C45 23 57 23 67 27L72 14L77 26C84 25 93 31 98 38L98 42C92 44 86 46 81 47C79 51 77 54 74 56L79 70L71 70L66 58C59 59 52 59 45 57L41 70L33 70L35 56C29 54 25 51 23 47C17 53 9 55 3 49C9 47 12 44 10 40Z M27 54L21 70L28 70L32 56Z M60 58L57 70L64 70L64 58Z',
  f: 'M50 40C40 34 34 37 30 39L14 50L22 43L10 44L27 37C20 28 12 14 2 8C18 8 34 14 44 30C48 16 62 4 84 2C76 12 70 22 64 31C68 30 72 31 75 34L88 37L75 39C72 43 66 46 60 46C56 46 53 44 50 40Z',
  t: 'M12 60C12 36 32 22 52 22C72 22 86 36 87 52C91 47 99 48 99 55C99 60 93 62 87 60L78 60L78 70L67 70L66 60L34 60L33 70L22 70L22 60Z',
  g: 'M50 4C62 4 68 16 66 28C78 34 86 48 82 70L74 61L67 70L59 61L50 70L41 61L33 70L26 61L18 70C14 48 22 34 34 28C32 16 38 4 50 4Z',
  i: 'M34 35C34 26 46 22 58 24C68 26 74 30 74 35C74 40 68 44 58 46C46 48 34 44 34 35Z M72 30C80 29 85 32 85 35C85 38 80 41 72 40Z M80 30C86 22 94 20 99 24L93 26L98 30C92 30 88 30 84 33Z M80 40C86 48 94 50 99 46L93 44L98 40C92 40 88 40 84 37Z M36 32C24 30 14 24 12 14C11 8 16 4 22 6L26 1L27 10C24 9 19 9 18 14C19 22 28 27 38 30Z M44 25L37 11L41 11L48 24Z M54 23L52 8L56 8L58 23Z M64 25L69 11L72 12L67 26Z M44 45L37 59L41 59L48 46Z M54 47L52 62L56 62L58 47Z M64 45L69 59L72 58L67 44Z',
  s: 'M8 68C24 56 38 70 52 64C66 58 60 46 50 42C38 37 40 22 54 16C66 11 80 14 86 24C92 24 97 28 97 33C97 39 90 42 84 40C80 34 70 30 62 34C56 38 62 44 70 48C84 55 82 70 64 72C44 74 30 62 8 68Z'};
export const HORN = 'M80 17L74 2L86 14Z M90 16L95 2L96 18Z';
