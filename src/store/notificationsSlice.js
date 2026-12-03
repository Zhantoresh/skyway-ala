import { createSlice, nanoid } from "@reduxjs/toolkit";

/**
 * In-app notification center (bell in the top bar). Each owner (guest / uid) has its own list
 * in localStorage — see listeners.js.
 *   { id, type: "booking" | "status" | "gate" | "trip" | "proposal" | "system", key, params, link, createdAt, read }
 */
export function createNotifications(saved = {}, owner = null) {
  return { owner, items: Array.isArray(saved.items) ? saved.items.slice(0, 50) : [] };
}

const notificationsSlice = createSlice({
  name: "notifications",
  initialState: createNotifications(),
  reducers: {
    notified: {
      reducer: (state, action) => {
        // the same event (e.g. "boarding started for KC 911") is shown only once
        if (action.payload.dedupeKey && state.items.some((item) => item.dedupeKey === action.payload.dedupeKey)) return;
        state.items.unshift(action.payload);
        state.items = state.items.slice(0, 50);
      },
      prepare: ({ type, key, params = {}, link = null, dedupeKey = null }) => ({
        payload: { id: nanoid(), type, key, params, link, dedupeKey, createdAt: Date.now(), read: false },
      }),
    },
    notificationRead: (state, action) => {
      const item = state.items.find((entry) => entry.id === action.payload);
      if (item) item.read = true;
    },
    allNotificationsRead: (state) => {
      state.items.forEach((item) => {
        item.read = true;
      });
    },
    notificationsCleared: (state) => {
      state.items = [];
    },
    notificationsSwitched: (_state, action) => action.payload,
  },
});

export const { notified, notificationRead, allNotificationsRead, notificationsCleared, notificationsSwitched } = notificationsSlice.actions;
export default notificationsSlice.reducer;
export const selectNotifications = (state) => state.notifications.items;
export const selectUnreadCount = (state) => state.notifications.items.filter((item) => !item.read).length;
