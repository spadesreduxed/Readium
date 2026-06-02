import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLogin, useRegister, getGetMeQueryKey } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useUser } from "../lib/UserContext";
import { useQueryClient } from "@tanstack/react-query";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").max(24, "Username must be at most 24 characters").regex(/^[a-zA-Z0-9_]+$/, "No spaces allowed"),
  displayName: z.string().min(1, "Display name is required").max(32, "Display name must be at most 32 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Confirm password is required"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export default function Auth() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const queryClient = useQueryClient();
  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (user && user.username) {
      setLocation("/");
    }
  }, [user, setLocation]);

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", displayName: "", password: "", confirmPassword: "" },
  });

  const onLoginSubmit = (data: z.infer<typeof loginSchema>) => {
    setErrorMsg("");
    loginMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation("/");
      },
      onError: () => {
        setErrorMsg("Error: Invalid username or password");
      }
    });
  };

  const onRegisterSubmit = (data: z.infer<typeof registerSchema>) => {
    setErrorMsg("");
    registerMutation.mutate({ data: { username: data.username, displayName: data.displayName, password: data.password } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation("/");
      },
      onError: () => {
        setErrorMsg("Error: Username already taken or invalid input");
      }
    });
  };

  const activeTabClass = "flex-1 py-2 font-bold uppercase bg-black text-white border-2 border-black outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 focus:ring-offset-white";
  const inactiveTabClass = "flex-1 py-2 font-bold uppercase bg-white text-black border-2 border-black hover:bg-black hover:text-white transition-colors outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 focus:ring-offset-white";

  return (
    <div className="min-h-screen bg-white text-black font-mono flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md border-2 border-black p-8">
        <h1 className="text-3xl font-bold uppercase tracking-widest text-center mb-8">
          READIUM_TERMINAL
        </h1>
        
        <div className="flex gap-4 mb-8">
          <button
            data-testid="tab-login"
            className={mode === "login" ? activeTabClass : inactiveTabClass}
            onClick={() => {
              setMode("login");
              setErrorMsg("");
            }}
          >
            Sign In
          </button>
          <button
            data-testid="tab-register"
            className={mode === "register" ? activeTabClass : inactiveTabClass}
            onClick={() => {
              setMode("register");
              setErrorMsg("");
            }}
          >
            Sign Up
          </button>
        </div>

        {errorMsg && (
          <div className="mb-6 font-bold">
            {errorMsg}
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-6">
            <div>
              <label className="block font-bold mb-2 uppercase">Username</label>
              <input
                {...loginForm.register("username")}
                type="text"
                className="w-full border-2 border-black p-3 outline-none focus:ring-2 focus:ring-black rounded-none bg-white text-black"
                data-testid="login-username"
              />
              {loginForm.formState.errors.username && <p className="mt-2 font-bold">Error: {loginForm.formState.errors.username.message}</p>}
            </div>
            <div>
              <label className="block font-bold mb-2 uppercase">Password</label>
              <input
                {...loginForm.register("password")}
                type="password"
                className="w-full border-2 border-black p-3 outline-none focus:ring-2 focus:ring-black rounded-none bg-white text-black"
                data-testid="login-password"
              />
              {loginForm.formState.errors.password && <p className="mt-2 font-bold">Error: {loginForm.formState.errors.password.message}</p>}
            </div>
            <button
              type="submit"
              disabled={loginMutation.isPending}
              data-testid="login-submit"
              className="w-full px-6 py-4 bg-black text-white font-bold uppercase border-2 border-black disabled:opacity-50 transition-colors rounded-none mt-4 hover:bg-white hover:text-black outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 focus:ring-offset-white"
            >
              {loginMutation.isPending ? "PLEASE WAIT..." : "SIGN IN"}
            </button>
          </form>
        ) : (
          <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-6">
            <div>
              <label className="block font-bold mb-2 uppercase">Username</label>
              <input
                {...registerForm.register("username")}
                type="text"
                className="w-full border-2 border-black p-3 outline-none focus:ring-2 focus:ring-black rounded-none bg-white text-black"
                data-testid="register-username"
              />
              {registerForm.formState.errors.username && <p className="mt-2 font-bold">Error: {registerForm.formState.errors.username.message}</p>}
            </div>
            <div>
              <label className="block font-bold mb-2 uppercase">Display Name</label>
              <input
                {...registerForm.register("displayName")}
                type="text"
                className="w-full border-2 border-black p-3 outline-none focus:ring-2 focus:ring-black rounded-none bg-white text-black"
                data-testid="register-display-name"
              />
              {registerForm.formState.errors.displayName && <p className="mt-2 font-bold">Error: {registerForm.formState.errors.displayName.message}</p>}
            </div>
            <div>
              <label className="block font-bold mb-2 uppercase">Password</label>
              <input
                {...registerForm.register("password")}
                type="password"
                className="w-full border-2 border-black p-3 outline-none focus:ring-2 focus:ring-black rounded-none bg-white text-black"
                data-testid="register-password"
              />
              {registerForm.formState.errors.password && <p className="mt-2 font-bold">Error: {registerForm.formState.errors.password.message}</p>}
            </div>
            <div>
              <label className="block font-bold mb-2 uppercase">Confirm Password</label>
              <input
                {...registerForm.register("confirmPassword")}
                type="password"
                className="w-full border-2 border-black p-3 outline-none focus:ring-2 focus:ring-black rounded-none bg-white text-black"
                data-testid="register-confirm-password"
              />
              {registerForm.formState.errors.confirmPassword && <p className="mt-2 font-bold">Error: {registerForm.formState.errors.confirmPassword.message}</p>}
            </div>
            <button
              type="submit"
              disabled={registerMutation.isPending}
              data-testid="register-submit"
              className="w-full px-6 py-4 bg-black text-white font-bold uppercase border-2 border-black disabled:opacity-50 transition-colors rounded-none mt-4 hover:bg-white hover:text-black outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 focus:ring-offset-white"
            >
              {registerMutation.isPending ? "PLEASE WAIT..." : "CREATE ACCOUNT"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
