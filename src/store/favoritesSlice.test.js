import { describe, expect, it } from "vitest";
import reducer, { toggleFavorite } from "./favoritesSlice.js";

const flight = { id: "KC911-20261204" };
const pending = (adding) => ({ type: toggleFavorite.pending.type, meta: { arg: { flight, adding } } });
const rejected = (adding) => ({ type: toggleFavorite.rejected.type, meta: { arg: { flight, adding } }, error: {} });

describe("favorites (optimistic)", () => {
  const empty = { owner: "u1", ids: [], status: "ready", error: null };
  it("adds at once and rolls back on error", () => {
    const added = reducer(empty, pending(true));
    expect(added.ids).toEqual([flight.id]);
    expect(reducer(added, rejected(true)).ids).toEqual([]);
  });
  it("removes at once and restores on error", () => {
    const removed = reducer({ ...empty, ids: [flight.id] }, pending(false));
    expect(removed.ids).toEqual([]);
    expect(reducer(removed, rejected(false)).ids).toEqual([flight.id]);
  });
});
