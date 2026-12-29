import { setCurrentUser } from "@/store/slices/user.slice";
import { api } from "@/utils/api";
import { useAppDispatch } from "@/utils/hooks/store";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import formStyles from "@/styles/shared/form.module.scss";
import styles from "./Register.module.scss";
import { TextField } from "../ui/TextField/TextField";
import buttonStyles from "@/styles/shared/button.module.scss";

export interface RegisterData {
  email: string;
  username: string;
  password: string;
}

function Register() {
  const { register, handleSubmit } = useForm<RegisterData>();

  const dispatch = useAppDispatch();
  const router = useRouter();

  const onSubmit = (data: RegisterData) => {
    api
      .post("auth/register", data)
      .then((r) => r.data.data)
      .then((user) => {
        dispatch(setCurrentUser(user));
        router.push("/debates");
      });
  };

  return (
    <form className={formStyles.form} onSubmit={handleSubmit(onSubmit)}>
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        {...register("email")}
      />
      <TextField
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        {...register("username")}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        {...register("password")}
      />
      <button
        className={`${buttonStyles.button} ${buttonStyles.primary} ${buttonStyles.contained} ${styles.submit}`}
        type="submit"
      >
        Register
      </button>
    </form>
  );
}

export default Register;
