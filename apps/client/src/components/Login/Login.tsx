import { setCurrentUser, User, UserRoles } from "@/store/slices/user.slice";
import { api } from "@/utils/api";
import { useAppDispatch } from "@/utils/hooks/store";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import formStyles from "@/styles/shared/form.module.scss";
import { TextField } from "../ui/TextField/TextField";
import buttonStyles from "@/styles/shared/button.module.scss";
import styles from "./Login.module.scss";

export interface LoginData {
  emailOrUsername: string;
  password: string;
}

function Login() {
  const { register, handleSubmit } = useForm<LoginData>();

  const dispatch = useAppDispatch();

  const router = useRouter();

  const onSubmit = (data: LoginData) => {
    api
      .post("auth/login", data)
      .then((r) => r.data.data)
      .then((user: User) => {
        dispatch(setCurrentUser(user));

        switch (user?.role) {
          case UserRoles.USER: {
            router.push("/debates");
            return;
          }
          case UserRoles.MODERATOR: {
            router.push("/activity");
            return;
          }
          case UserRoles.ADMIN: {
            return;
          }
        }
      });
  };

  return (
    <form className={formStyles.form} onSubmit={handleSubmit(onSubmit)}>
      <TextField
        label="Email or username"
        autoComplete="username"
        autoCapitalize="none"
        {...register("emailOrUsername")}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        {...register("password")}
      />
      <button
        className={`${buttonStyles.button} ${buttonStyles.primary} ${buttonStyles.contained} ${styles.submit}`}
        type="submit"
      >
        Log in
      </button>
    </form>
  );
}

export default Login;
