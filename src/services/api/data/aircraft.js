// Cabin layouts used to draw the seat map and count seats.
// layout: letters of one row, "|" marks the aisle.
export const AIRCRAFT = {
  "A320neo": {
    name: "Airbus A320neo",
    speedKmh: 830,
    cabins: [
      { cabin: "business", rows: [1, 4], layout: "AC|DF" },
      { cabin: "economy", rows: [6, 30], layout: "ABC|DEF" },
    ],
  },
  "A321neo": {
    name: "Airbus A321neo",
    speedKmh: 830,
    cabins: [
      { cabin: "business", rows: [1, 4], layout: "AC|DF" },
      { cabin: "economy", rows: [6, 34], layout: "ABC|DEF" },
    ],
  },
  "A321LR": {
    name: "Airbus A321LR",
    speedKmh: 840,
    cabins: [
      { cabin: "business", rows: [1, 4], layout: "AC|DF" },
      { cabin: "economy", rows: [6, 32], layout: "ABC|DEF" },
    ],
  },
  "E190-E2": {
    name: "Embraer E190-E2",
    speedKmh: 800,
    cabins: [
      { cabin: "business", rows: [1, 3], layout: "A|DF" },
      { cabin: "economy", rows: [5, 26], layout: "AC|DF" },
    ],
  },
  "B737-8": {
    name: "Boeing 737-8",
    speedKmh: 830,
    cabins: [
      { cabin: "business", rows: [1, 3], layout: "AC|DF" },
      { cabin: "economy", rows: [5, 31], layout: "ABC|DEF" },
    ],
  },
  "B767-300ER": {
    name: "Boeing 767-300ER",
    speedKmh: 850,
    cabins: [
      { cabin: "business", rows: [1, 6], layout: "AC|D|HK" },
      { cabin: "economy", rows: [10, 36], layout: "AC|DEF|HK" },
    ],
  },
  "A330-300": {
    name: "Airbus A330-300",
    speedKmh: 860,
    cabins: [
      { cabin: "business", rows: [1, 7], layout: "AC|DG|HK" },
      { cabin: "economy", rows: [10, 40], layout: "ABC|DEG|HJK" },
    ],
  },
};

// All seats of an aircraft: [{ id: "12C", row: 12, letter: "C", cabin: "economy" }]
export function seatsOf(aircraftCode) {
  const aircraft = AIRCRAFT[aircraftCode];
  if (!aircraft) return [];
  const seats = [];
  for (const { cabin, rows, layout } of aircraft.cabins) {
    const letters = layout.replaceAll("|", "").split("");
    for (let row = rows[0]; row <= rows[1]; row += 1) {
      if (row === 13) continue; // many airlines skip row 13
      for (const letter of letters) seats.push({ id: `${row}${letter}`, row, letter, cabin });
    }
  }
  return seats;
}

export const seatCount = (aircraftCode) => seatsOf(aircraftCode).length;
