const FILM_PARTS = {
  causeway: { night: true, shots: () => [
      { move: moveShot(V(15, 8, -28), V(11, 6.5, -44), V(0, 0, -96)) },
      { move: moveShot(V(1.9, 1.5, -391), V(1.4, 1.5, -395), V(0.2, 1.5, -430)) }, squadShot()],
    orders: ['10 JUNE 1944, 11:30 PM', 'THE CAUSEWAY NORTH OF CARENTAN', '', 'ONE ROAD. FOUR BRIDGES.', 'GET ACROSS BEFORE DAWN.', 'TAKE THE FARM BEYOND.'] },
  town: { shots: () => [
      { move: moveShot(V(0, 15, 26), V(0, 12, 12), V(TOWER.x, 12, TOWER.z)) },
      { move: moveShot(V(TOWN_NEST.x + 3.4, 1.7, TOWN_NEST.z - 5), V(TOWN_NEST.x + 2.8, 1.6, TOWN_NEST.z - 4.2), V(0, 1.4, 0)) }, squadShot()],
    orders: ['12 JUNE 1944, 7:00 AM', 'CARENTAN, NORMANDY', '', 'SILENCE THE GUN ON MAIN STREET.', 'FIND THE SNIPER.', 'CLEAR THE TOWN HALL.'],
    end: () => moveShot(V(16, 5, -168), V(34, 24, -148), V(TOWER.x, 9, TOWER.z)) },
  gulch: { shots: () => [
      { move: moveShot(V(-26, 13, 24), V(-20, 10, 18), V(20, 0, -110)) },
      { move: moveShot(V(38, 1.6, -152), V(34, 1.6, -148), V(4, 1.6, 0)) }, { move: moveShot(V(3, 2.9, 8.5), V(4, 2.6, 7.6), V(16, 0.7, 0.6)) }],
    orders: ['13 JUNE 1944, 9:30 AM', 'SOUTH-WEST OF CARENTAN', '', 'GERMAN ARMOR IS COUNTERATTACKING.', 'HOLD THE HEDGEROW.', 'TANKS ARE ON THE WAY.'] },
};
