const FILM_PARTS = {
  volga: { night: true, shots: () => [
      { move: moveShot(V(-22, 6, 46), V(-16, 5, 38), V(4, 15, -230)), start: () => { for (let i = 0; i < 5; i++) setTimeout(() => film.mode === 'intro' && boomAt(rand(-70, 70), landY(0, -250) + 1, rand(-240, -280), 7), i * 280); } },
      { move: moveShot(V(FARM_NEST.x + 4, 2.1, FARM_NEST.z - 6), V(FARM_NEST.x + 3, 2, FARM_NEST.z - 5), V(4, 1.2, -10)) },
      { move: moveShot(V(player.pos.x - 5, 1.35, TRENCH_Z + 0.6), V(player.pos.x - 3.6, 1.3, TRENCH_Z + 0.5), V(player.pos.x + 6, 1.05, TRENCH_Z)) }],
    orders: ['16 APRIL 1945, 3:00 AM', 'THE SEELOW HEIGHTS', '', 'WAIT FOR THE RED FLARES.', 'CROSS THE VALLEY.', 'TAKE THE HEIGHTS.'] },
  push: { shots: () => [
      { move: moveShot(V(0, 16, 40), V(0, 12, 26), V(0, 4, -90)) },
      { move: moveShot(V(-5.6, 1.1, 14), V(-5, 1.2, 17), V(-1, 2, 34)) }, squadShot()],
    orders: ['28 APRIL 1945', 'MOABIT, BERLIN', '', 'WATCH EVERY WINDOW.', 'GET THE TANKS TO THE RIVER.', 'TAKE THE MOLTKE BRIDGE.'],
    end: () => moveShot(V(16, 6, FAR_QUAY_Z + 6), V(30, 26, FAR_QUAY_Z + 34), V(-4, 9, MINISTRY_Z)) },
  house: { shots: () => { const R = TOP_FLOOR * FLOOR_H; return [
      { move: moveShot(V(0, 12, 132), V(0, 10, 118), V(0, 9, 0)) },
      { move: moveShot(V(15, R + 8, 14), V(12, R + 7.4, 11), V(-0.6, R + 4.6, -0.5)) }, squadShot()]; },
    orders: ['30 APRIL 1945, 1:00 PM', 'THE KONIGSPLATZ, BERLIN', '', 'CROSS THE SQUARE.', 'BREAK INTO THE REICHSTAG.', 'RAISE THE FLAG ON THE ROOF.'],
    end: () => { const R = TOP_FLOOR * FLOOR_H; return moveShot(V(5, R + 5.5, 10), V(20, R + 17, 52), V(-0.8, R + 5, -0.5), V(0, R - 2, 0)); } },
};
