import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLogin, useRegister } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useUser } from "../lib/UserContext";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

const registerSchema = z
  .object({
    username: z
      .string()
      .min(3, "At least 3 characters")
      .max(24, "At most 24 characters")
      .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, underscores only"),
    displayName: z
      .string()
      .min(1, "Required")
      .max(32, "At most 32 characters"),
    password: z.string().min(6, "At least 6 characters"),
    confirmPassword: z.string().min(1, "Required"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type LoginData = z.infer<typeof loginSchema>;
type RegisterData = z.infer<typeof registerSchema>;

export default function Auth() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [, setLocation] = useLocation();
  const { user, setUser } = useUser();
  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (user?.username) {
      setLocation("/");
    }
  }, [user, setLocation]);

  const loginForm = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const registerForm = useForm<RegisterData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", displayName: "", password: "", confirmPassword: "" },
  });

  const onLoginSubmit = (data: LoginData) => {
    setErrorMsg("");
    loginMutation.mutate(
      { data },
      {
        onSuccess: (returned) => {
          setUser(returned as Parameters<typeof setUser>[0]);
          setLocation("/");
        },
        onError: () => {
          setErrorMsg("Error: Invalid username or password.");
        },
      }
    );
  };

  const onRegisterSubmit = (data: RegisterData) => {
    setErrorMsg("");
    registerMutation.mutate(
      { data: { username: data.username, displayName: data.displayName, password: data.password } },
      {
        onSuccess: (returned) => {
          setUser(returned as Parameters<typeof setUser>[0]);
          setLocation("/");
        },
        onError: (err: unknown) => {
          const status = (err as { status?: number })?.status;
          if (status === 409) {
            setErrorMsg("Error: Username already taken.");
          } else {
            setErrorMsg("Error: Could not create account. Please try again.");
          }
        },
      }
    );
  };

  const activeTab =
    "flex-1 py-2 font-bold uppercase bg-black text-white border-2 border-black";
  const inactiveTab =
    "flex-1 py-2 font-bold uppercase bg-white text-black border-2 border-black hover:bg-black hover:text-white";

  const inputClass =
    "w-full border-2 border-black p-3 outline-none bg-white text-black rounded-none focus:ring-2 focus:ring-black";
  const labelClass = "block font-bold mb-1 uppercase text-sm";
  const errorClass = "mt-1 font-bold text-sm";
  const submitClass =
    "w-full px-6 py-4 bg-black text-white font-bold uppercase border-2 border-black disabled:opacity-50 rounded-none hover:bg-white hover:text-black mt-2";

  return (
    <div className="min-h-screen bg-white text-black font-mono flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm border-2 border-black p-8">
        <h1 className="text-3xl font-bold uppercase tracking-widest text-center mb-8">
          READIUM
        </h1>

        <div className="flex mb-8">
          <button
            data-testid="tab-login"
            className={mode === "login" ? activeTab : inactiveTab}
            onClick={() => { setMode("login"); setErrorMsg(""); }}
          >
            Sign In
          </button>
          <button
            data-testid="tab-register"
            className={mode === "register" ? activeTab : inactiveTab}
            onClick={() => { setMode("register"); setErrorMsg(""); }}
          >
            Sign Up
          </button>
        </div>

        {errorMsg && (
          <p className="mb-4 font-bold border-2 border-black p-3">{errorMsg}</p>
        )}

        {mode === "login" ? (
          <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
            <div>
              <label className={labelClass}>Username</label>
              <input
                {...loginForm.register("username")}
                type="text"
                autoComplete="username"
                className={inputClass}
                data-testid="login-username"
              />
              {loginForm.formState.errors.username && (
                <p className={errorClass}>Error: {loginForm.formState.errors.username.message}</p>
              )}
            </div>
            <div>
              <label className={labelClass}>Password</label>
              <input
                {...loginForm.register("password")}
                type="password"
                autoComplete="current-password"
                className={inputClass}
                data-testid="login-password"
              />
              {loginForm.formState.errors.password && (
                <p className={errorClass}>Error: {loginForm.formState.errors.password.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={loginMutation.isPending}
              data-testid="login-submit"
              className={submitClass}
            >
              {loginMutation.isPending ? "PLEASE WAIT..." : "SIGN IN"}
            </button>
          </form>
        ) : (
          <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
            <div>
              <label className={labelClass}>Username</label>
              <input
                {...registerForm.register("username")}
                type="text"
                autoComplete="username"
                className={inputClass}
                data-testid="register-username"
              />
              {registerForm.formState.errors.username && (
                <p className={errorClass}>Error: {registerForm.formState.errors.username.message}</p>
              )}
            </div>
            <div>
              <label className={labelClass}>Display Name</label>
              <input
                {...registerForm.register("displayName")}
                type="text"
                className={inputClass}
                data-testid="register-display-name"
              />
              {registerForm.formState.errors.displayName && (
                <p className={errorClass}>Error: {registerForm.formState.errors.displayName.message}</p>
              )}
            </div>
            <div>
              <label className={labelClass}>Password</label>
              <input
                {...registerForm.register("password")}
                type="password"
                autoComplete="new-password"
                className={inputClass}
                data-testid="register-password"
              />
              {registerForm.formState.errors.password && (
                <p className={errorClass}>Error: {registerForm.formState.errors.password.message}</p>
              )}
            </div>
            <div>
              <label className={labelClass}>Confirm Password</label>
              <input
                {...registerForm.register("confirmPassword")}
                type="password"
                autoComplete="new-password"
                className={inputClass}
                data-testid="register-confirm-password"
              />
              {registerForm.formState.errors.confirmPassword && (
                <p className={errorClass}>Error: {registerForm.formState.errors.confirmPassword.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={registerMutation.isPending}
              data-testid="register-submit"
              className={submitClass}
            >
              {registerMutation.isPending ? "PLEASE WAIT..." : "CREATE ACCOUNT"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
