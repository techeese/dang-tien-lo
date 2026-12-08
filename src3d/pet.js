/* Linh thú ngồi cạnh nhân vật. Hình lấy từ bộ vẽ chung (beast.js, biến toàn cục Beast): vẽ lên một canvas nhỏ rồi dán lên tấm phẳng quay mặt về máy quay,
   nên con thú ở cảnh 3D, ở cảnh Cổ điển và trên thẻ trong Động phủ là cùng một con. Không nạp được beast.js thì bỏ qua, cảnh vẫn chạy. */
import * as THREE from 'three';
import { C, mixC } from './util.js';

export function makePet(scene, quality) {
  const B = typeof window !== 'undefined' ? window.Beast : null, P = {busy: false};
  if (!B) { P.set = P.fx = P.update = P.setLook = P.setPath = () => {}; return P; }
  const CH = quality.low ? 192 : 256, CW = CH * 1.25, SPAN = 1.55, GROUND = 0.92;   // canvas cao bằng 1,55 lần con thú (chừa chỗ lúc nhảy, tim bay, đuôi xòe); chân thú ở 92% chiều cao
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, fog: false});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.name = 'pet'; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 2; scene.add(mesh);
  const A = B.actor(), tint = C('#ffffff'); let acc = 9, path = null, bh = 0.6, lastKey = '';
  const paint = T => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, CW, CH); const px = CH / SPAN; c.translate(CW / 2, CH * GROUND); c.scale(px, px); A.draw(c, T, null, true); tex.needsUpdate = true; };
  P.set = v => { A.set(v); mesh.visible = A.on; acc = 9; };
  P.fx = name => { A.fx(name); acc = 9; };
  P.setPath = p => { path = p || null; };
  P.setLook = look => { tint.copy(mixC('#ffffff', look.disc.glow, 0.16)).multiplyScalar(look.stars > 0 ? 0.9 : 1); };
  P.update = (dt, T, st) => {
    P.busy = A.on && A.busy; if (!A.on) return;
    A.step(dt); acc += dt;
    const o = A.state; bh = o.egg ? 0.44 : 0.58 + 0.07 * o.st;
    /* Đan tu có đan lô lơ lửng bên trái, nên thú ngồi nhích ra phía trước */
    const x0 = path === 'dan' ? -0.9 : -0.94, z0 = path === 'dan' ? 0.78 : 0.16, h = SPAN * bh;   // ngồi sát bên trái bồ đoàn, hơi lùi về sau để khỏi chờm lên tên cảnh giới ở góc dưới
    mesh.scale.set(h * 1.25, h, 1); mesh.position.set(x0 + A.dx * bh, 0.012 + h * (GROUND - 0.5), z0); mesh.quaternion.copy(st.camQ);
    mat.color.copy(tint).multiplyScalar(1 - 0.4 * (st.storm || 0));
    if (A.busy || A.key !== lastKey || acc >= (quality.low ? 0.125 : 0.08)) { acc = 0; lastKey = A.key; paint(T); }   // lúc yên chỉ vẽ lại chừng 12 lần mỗi giây
  };
  return P;
}
