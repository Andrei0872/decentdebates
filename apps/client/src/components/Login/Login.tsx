import { PublicUser } from "@decentdebates/shared-types";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button/Button";
import { setCurrentUser, UserRoles } from "@/store/slices/user.slice";
import { getLoginErrorMessage, login, LoginData } from "@/utils/api/auth";
import { useAppDispatch } from "@/utils/hooks/store";
import { ErrorMessage } from "../shared/ErrorMessage";
import formStyles from "../shared/form.module.scss";
import { TextField } from "../ui/TextField/TextField";
import styles from "./Login.module.scss";

function Login() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginData>();

  const dispatch = useAppDispatch();

  const router = useRouter();

  const openStartPage = (role: PublicUser["role"]) => {
    switch (role) {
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
  };

  const onSubmit = async (data: LoginData) => {
    try {
      const user = await login(data);
      dispatch(setCurrentUser(user));
      openStartPage(user.role);
    } catch (error) {
      setError("root", { message: getLoginErrorMessage(error) });
    }
  };

  return (
    <form
      className={formStyles.form}
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      noValidate
    >
      <TextField
        label="Email or username"
        autoComplete="username"
        autoCapitalize="none"
        error={errors.emailOrUsername?.message}
        {...register("emailOrUsername", {
          required: "Enter your email or username.",
        })}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password", { required: "Enter your password." })}
      />
      {errors.root ? <ErrorMessage>{errors.root.message}</ErrorMessage> : null}
      <Button
        variant="primary"
        className={styles.submit}
        type="submit"
        disabled={isSubmitting}
      >
        Log in
      </Button>
    </form>
  );
}

export default Login;
