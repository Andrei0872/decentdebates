import {
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
  type PasswordError,
  USERNAME_MAX_LENGTH,
  type UsernameError,
  validatePassword,
  validateUsername,
} from "@decentdebates/shared-types";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button/Button";
import { setCurrentUser } from "@/store/slices/user.slice";
import {
  getRegisterErrorMessage,
  RegisterData,
  registerUser,
} from "@/utils/api/auth";
import { useAppDispatch } from "@/utils/hooks/store";
import { ErrorMessage } from "../shared/ErrorMessage";
import formStyles from "../shared/form.module.scss";
import { TextField } from "../ui/TextField/TextField";
import styles from "./Register.module.scss";

const USERNAME_MESSAGES: Record<UsernameError, string> = {
  REQUIRED: "Enter a username.",
  TOO_LONG: `The username can have at most ${USERNAME_MAX_LENGTH} characters.`,
  CONTAINS_AT: "The username can't contain @.",
};

const PASSWORD_MESSAGES: Record<PasswordError, string> = {
  TOO_SHORT: `The password needs at least ${PASSWORD_MIN_LENGTH} characters.`,
  TOO_LONG: `The password is too long: use at most ${PASSWORD_MAX_BYTES} bytes.`,
};

const checkUsername = (username: string) => {
  const error = validateUsername(username);
  return error === null || USERNAME_MESSAGES[error];
};

const checkPassword = (password: string) => {
  const error = validatePassword(password);
  return error === null || PASSWORD_MESSAGES[error];
};

function Register() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterData>();

  const dispatch = useAppDispatch();
  const router = useRouter();

  const onSubmit = async (data: RegisterData) => {
    try {
      const user = await registerUser(data);
      dispatch(setCurrentUser(user));
      router.push("/debates");
    } catch (error) {
      setError("root", { message: getRegisterErrorMessage(error) });
    }
  };

  return (
    <form
      className={formStyles.form}
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      noValidate
    >
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email", {
          required: "Enter your email.",
          pattern: {
            value: /^[^\s@]+@[^\s@]+$/,
            message: "Enter a valid email address.",
          },
        })}
      />
      <TextField
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        error={errors.username?.message}
        {...register("username", { validate: checkUsername })}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        error={errors.password?.message}
        {...register("password", { validate: checkPassword })}
      />
      {errors.root ? <ErrorMessage>{errors.root.message}</ErrorMessage> : null}
      <Button
        variant="primary"
        className={styles.submit}
        type="submit"
        disabled={isSubmitting}
      >
        Register
      </Button>
    </form>
  );
}

export default Register;
