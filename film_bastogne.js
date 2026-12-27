const FILM_PARTS = {
  woods: { shots: () => { const h = HOLES[Math.floor(HOLES.length / 2)], gy = groundY(h[0], h[1]); return [
      { move: moveShot(V(9, 12, 46), V(6, 9.5, 36), V(0, 0, 4)) },
      { move: moveShot(V(h[0] + 3.4, gy + 1.5, h[1] + 3.2), V(h[0] + 2.6, gy + 1.35, h[1] + 2.4), V(h[0] - 24, gy + 0.6, h[1] - 8)), start: () => { shellHit(h[0] - 32, h[1] - 14, 'shell'); setTimeout(() => film.mode === 'intro' && shellHit(h[0] - 46, h[1] - 4, 'shell'), 600); } }, squadShot()]; },
    orders: ['20 DECEMBER 1944', 'THE BOIS JACQUES, NEAR BASTOGNE', '', 'BRING THE PATROL HOME.', 'GET TO THE FOXHOLE LINE.', 'HOLD IT.'] },
  drop: { shots: () => [
      { move: moveShot(V(-34, 17, 26), V(-28, 14, 18), V(6, 0, -50)) },
      { move: moveShot(V(21, 1.4, 22), V(17, 1.5, 24), V(34, 3.6, 40)) }, squadShot()],
    orders: ['23 DECEMBER 1944', 'BASTOGNE, BELGIUM', '', 'THE SKY IS CLEAR AT LAST.', 'MARK THE DROP ZONE.', 'BRING IN THE AMMUNITION.'] },
  xmas: { shots: () => [
      { move: moveShot(V(70, 9, 21), V(61, 7.5, 20.5), V(2, 2, 20)) },
      { move: moveShot(V(9.5, 1.6, -66), V(8.4, 1.5, -62), V(-34, 2, -84)) }, squadShot()],
    orders: ['25 DECEMBER 1944, BEFORE DAWN', 'A VILLAGE WEST OF BASTOGNE', '', 'GERMAN TANKS HAVE BROKEN IN.', 'REACH THE COMMAND POST.', 'GET A BAZOOKA. STOP THEM.'] },
};
