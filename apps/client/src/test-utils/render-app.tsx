import { configureStore } from "@reduxjs/toolkit";
import { PublicUser, UserRoles } from "@decentdebates/shared-types";
import { render } from "@testing-library/react";
import { ReactNode } from "react";
import { Provider } from "react-redux";
import { AuthHydrator } from "@/app/AuthHydrator";
import { Toaster } from "@/components/ui/Toast/Toaster";
import { debatesSlice } from "@/store/slices/debates.slice";
import { moderatorSlice } from "@/store/slices/moderator.slice";
import { userReducer } from "@/store/slices/user.slice";

export const buildUser = (overrides: Partial<PublicUser> = {}): PublicUser => ({
  id: 1,
  username: "ana",
  email: "ana@example.com",
  role: UserRoles.USER,
  ...overrides,
});

export const storeUserInBrowser = (user: PublicUser) =>
  localStorage.setItem("@@user", JSON.stringify(user));

export const renderApp = (ui: ReactNode) => {
  const store = configureStore({
    reducer: {
      user: userReducer,
      [debatesSlice.name]: debatesSlice.reducer,
      [moderatorSlice.name]: moderatorSlice.reducer,
    },
  });

  return render(
    <Toaster>
      <Provider store={store}>
        <AuthHydrator>{ui}</AuthHydrator>
      </Provider>
    </Toaster>,
  );
};
