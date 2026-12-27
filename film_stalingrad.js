const FILM_PARTS = {
  volga: { night: true, shots: () => [
      { move: moveShot(V(34, 15, 74), V(26, 13, 58), V(-6, 6, -60)), start: () => { boomAt(-22, 3, -44); setTimeout(() => film.mode === 'intro' && boomAt(14, 3, -70), 500); } },
      { move: moveShot(V(-5.2, 1.5, -146), V(-4.2, 1.6, -152), V(1, 3, -203)) },
      { move: k => filmLook(V(boat.x - 6 + k, 2.2, boat.z - 9 + k * 1.5), V(boat.x, 0.9, boat.z + 1)) }],
    orders: ['14 SEPTEMBER 1942, BY NIGHT', 'THE VOLGA, STALINGRAD', '', 'CROSS THE RIVER.', 'FIGHT UP THE RAVINE.', 'TAKE THE CORNER BUILDING.'],
    end: () => moveShot(V(5, 7, -236), V(12, 30, -196), V(0, 9, -282)) },
  house: { night: true, shots: () => [
      { move: moveShot(V(-34, 11, 58), V(-28, 9, 50), V(0, 6, -4)) },
      { move: moveShot(V(2.4, 1.3, 9), V(1.4, 1.4, 11), V(-6, 1.6, 44)), start: () => boomAt(-30, 1.5, 62) }, squadShot()],
    orders: ['LATE SEPTEMBER 1942', 'A SQUARE IN STALINGRAD', '', 'STORM THE HOUSE ON THE SQUARE.', 'FLOOR BY FLOOR.', 'THEN HOLD IT.'],
    end: () => moveShot(V(-9, 5, 26), V(-20, 24, 58), V(0, 7, -6)) },
  push: { shots: () => [
      { move: moveShot(V(0, 15, -48), V(0, 12, -60), V(0, 8, -180)) },
      { move: moveShot(V(3.8, 1.2, -8), V(3.2, 1.3, -13), V(TRAM_NEST.x - 1, 1.6, TRAM_NEST.z)) }, squadShot()],
    orders: ['JANUARY 1943', 'THE CENTRE OF STALINGRAD', '', 'THE GERMANS ARE SURROUNDED.', 'DO NOT SHOOT MEN WHO SURRENDER.', 'TAKE THE DEPARTMENT STORE.'],
    end: () => moveShot(V(4, 6, -122), V(10, 26, -92), V(0, 7, -180)) },
};
