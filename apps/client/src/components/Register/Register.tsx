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

const MAX_USERNAME_LENGTH = 80;
const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_BYTES = 72;

const validateUsername = (username: string) => {
  if (!username.trim()) {
    return "Enter a username.";
  }
  return !username.includes("@") || "The username can't contain @.";
};

const validatePassword = (password: string) => {
  if (Array.from(password).length < MIN_PASSWORD_LENGTH) {
    return `The password needs at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return (
    new TextEncoder().encode(password).length <= MAX_PASSWORD_BYTES ||
    `The password is too long: use at most ${MAX_PASSWORD_BYTES} bytes.`
  );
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
        {...register("username", {
          validate: validateUsername,
          maxLength: {
            value: MAX_USERNAME_LENGTH,
            message: `The username can have at most ${MAX_USERNAME_LENGTH} characters.`,
          },
        })}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={errors.password?.message}
        {...register("password", { validate: validatePassword })}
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
