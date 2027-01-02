import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { PublicUser, UserRoles } from "@decentdebates/shared-types";
import { RootState } from "..";

export const USER_STORAGE_KEY = "@@user";

export { UserRoles };

export interface UserState {
  currentUser: PublicUser | null;
  isHydrated: boolean;
}

export type User = UserState["currentUser"];

const initialState: UserState = {
  currentUser: null,
  isHydrated: false,
};

export const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    hydrateUser(state, action: PayloadAction<UserState["currentUser"]>) {
      state.currentUser = action.payload;
      state.isHydrated = true;
    },
    setCurrentUser(
      state,
      action: PayloadAction<UserState["currentUser"] | null>,
    ) {
      state.currentUser = action.payload;

      if (action.payload) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(action.payload));
      } else {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    },
  },
});

export const { hydrateUser, setCurrentUser } = userSlice.actions;

export const userReducer = userSlice.reducer;

export const selectCurrentUser = (s: RootState) => s.user.currentUser;

export const selectIsHydrated = (s: RootState) => s.user.isHydrated;
