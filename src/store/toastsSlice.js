import { createSlice, nanoid } from "@reduxjs/toolkit";

// Short pop-up messages. { id, kind: "success" | "error" | "info", key, params }
const toastsSlice = createSlice({
  name: "toasts",
  initialState: [],
  reducers: {
    toastAdded: {
      reducer: (state, action) => {
        state.push(action.payload);
        if (state.length > 4) state.shift();
      },
      prepare: ({ kind = "info", key, params = {}, action = null }) => ({ payload: { id: nanoid(), kind, key, params, action } }),
    },
    toastRemoved: (state, action) => state.filter((toast) => toast.id !== action.payload),
  },
});

export const { toastAdded, toastRemoved } = toastsSlice.actions;
export default toastsSlice.reducer;
