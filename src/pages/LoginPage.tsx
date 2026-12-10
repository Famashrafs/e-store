import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import AuthShell from "../components/AuthShell";
import GoogleSignInButton, {
  googleSignInConfigured,
} from "../components/GoogleSignInButton";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

interface FormValues {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

function fieldClass(hasError: boolean): string {
  return `w-full bg-transparent border-b-2 ${
    hasError ? "border-red-700" : "border-ink/25"
  } py-3 text-base text-ink placeholder-muted/70 focus:outline-none focus:border-ink transition-colors`;
}

const labelClass = "text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted";

function LoginPage() {
  const {
    user,
    loading: sessionLoading,
    signIn,
    signInWithGoogle,
    signUp,
    signOut,
  } = useAuth();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [values, setValues] = useState<FormValues>({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const setField =
    (field: keyof FormValues) => (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [field]: value }));
    };

  function switchMode(nextIsLogin: boolean) {
    setIsLogin(nextIsLogin);
    setFormError(null);
    setFieldErrors({});
  }

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {};

    if (!EMAIL_PATTERN.test(values.email.trim())) {
      errors.email = "Enter a valid email address";
    }

    if (values.password.length < MIN_PASSWORD_LENGTH) {
      errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
    }

    if (!isLogin && values.password !== values.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    return errors;
  }

  function reportAuthError(error: unknown) {
    if (error instanceof ApiError) {
      const nextFieldErrors: Record<string, string> = {};

      for (const field of error.fields) {
        nextFieldErrors[field.field] = field.message;
      }

      setFieldErrors(nextFieldErrors);
      setFormError(error.message);
    } else {
      setFormError("Something went wrong. Please try again.");
    }
  }

  async function handleGoogleCredential(credential: string) {
    setFormError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      await signInWithGoogle(credential);
      navigate("/");
    } catch (error) {
      reportAuthError(error);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const errors = validate();
    setFieldErrors(errors);
    setFormError(null);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      if (isLogin) {
        await signIn({
          email: values.email.trim(),
          password: values.password,
          rememberMe,
        });
      } else {
        await signUp({
          email: values.email.trim(),
          password: values.password,
          name: `${values.firstName} ${values.lastName}`.trim(),
        });
      }

      navigate("/");
    } catch (error) {
      reportAuthError(error);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    setSubmitting(true);

    try {
      await signOut();
    } finally {
      setSubmitting(false);
    }
  }

  const headline = user
    ? "Your account, ready."
    : isLogin
      ? "Welcome back to the store."
      : "Join the store in a minute.";

  const note = user
    ? "Your wishlist, orders and details live here."
    : isLogin
      ? "Sign in to see your wishlist, follow your orders and check out faster."
      : "One account for the wishlist, your orders and a faster checkout.";

  // One control, two clear sides: the knob slides between the sign-in and the
  // sign-up icon, and either side is a real button.
  const modeToggle = (
    <div
      role="group"
      aria-label="Switch between login and sign up"
      className="relative flex h-11 w-[104px] shrink-0 items-center justify-between rounded-full bg-ink p-1"
    >
      <span
        aria-hidden="true"
        className={`absolute left-1 top-1 h-9 w-9 rounded-full bg-cream transition-transform duration-300 ease-out ${
          isLogin ? "translate-x-0" : "translate-x-[60px]"
        }`}
      />
      <button
        type="button"
        onClick={() => switchMode(true)}
        aria-label="Sign in"
        aria-pressed={isLogin}
        className="relative z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-none bg-transparent"
      >
        <LogIn
          size={18}
          aria-hidden="true"
          className={isLogin ? "text-ink" : "text-cream/60"}
        />
      </button>
      <button
        type="button"
        onClick={() => switchMode(false)}
        aria-label="Create account"
        aria-pressed={!isLogin}
        className="relative z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-none bg-transparent"
      >
        <UserPlus
          size={18}
          aria-hidden="true"
          className={!isLogin ? "text-ink" : "text-cream/60"}
        />
      </button>
    </div>
  );

  const googleBlock = (text: "continue_with" | "signup_with") =>
    googleSignInConfigured() ? (
      <>
        <div className="flex items-center gap-3 pt-6 text-muted">
          <span className="h-px flex-1 bg-line" />
          <span className="text-[0.65rem] font-bold uppercase tracking-[0.18em]">
            or
          </span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <div className="pt-5">
          <GoogleSignInButton
            onCredential={handleGoogleCredential}
            text={text}
            width={300}
          />
        </div>
      </>
    ) : null;

  return (
    <AuthShell eyebrow="Account" headline={headline} note={note}>
      {sessionLoading ? (
        <p className="m-0 text-base text-ink">Checking your session…</p>
      ) : user ? (
        <div>
          <h2 className="m-0 text-2xl font-black tracking-[-0.02em] text-ink">
            You are signed in
          </h2>
          <p className="m-0 mt-2 text-lg font-bold text-ink">
            {user.name || "Your account"}
          </p>
          <p className="m-0 text-sm text-muted">{user.email}</p>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={submitting}
            className="mt-8 w-full cursor-pointer rounded-md border-2 border-ink bg-ink py-3 text-base font-bold text-cream disabled:opacity-60"
          >
            {submitting ? "Signing out…" : "Sign out"}
          </button>
          <Link to="/" className="mt-6 inline-block text-sm text-ink underline">
            Back to the store
          </Link>
        </div>
      ) : (
        <div>
          <div className="flex items-start justify-between gap-4">
            <h2 className="m-0 text-2xl font-black tracking-[-0.02em] text-ink">
              {isLogin ? "Login" : "Sign Up"}
            </h2>
            {modeToggle}
          </div>

          {formError !== null && (
            <p
              role="alert"
              className="mt-5 mb-0 rounded border border-sale/40 bg-sale/10 px-3 py-2 text-sm text-sale"
            >
              {formError}
            </p>
          )}

          <form className="mt-7" onSubmit={handleSubmit} noValidate>
            {!isLogin && (
              <div className="mb-5 grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="firstName" className={labelClass}>
                    First name
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    placeholder="First name"
                    value={values.firstName}
                    onChange={setField("firstName")}
                    autoComplete="given-name"
                    className={fieldClass(false)}
                  />
                </div>
                <div>
                  <label htmlFor="lastName" className={labelClass}>
                    Last name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    placeholder="Last name"
                    value={values.lastName}
                    onChange={setField("lastName")}
                    autoComplete="family-name"
                    className={fieldClass(false)}
                  />
                </div>
              </div>
            )}

            <div className="mb-5">
              <label htmlFor="email" className={labelClass}>
                Email
              </label>
              <input
                id="email"
                type="email"
                placeholder="Email"
                value={values.email}
                onChange={setField("email")}
                autoComplete="email"
                aria-invalid={fieldErrors.email ? true : undefined}
                className={fieldClass(Boolean(fieldErrors.email))}
              />
              {fieldErrors.email && (
                <p className="mt-1 mb-0 text-sm text-red-800">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="mb-5">
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={values.password}
                  onChange={setField("password")}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  aria-invalid={fieldErrors.password ? true : undefined}
                  className={fieldClass(Boolean(fieldErrors.password))}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-0 top-2.5 cursor-pointer border-none bg-transparent p-1 text-muted hover:text-ink"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 mb-0 text-sm text-red-800">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {!isLogin && (
              <div className="mb-5">
                <label htmlFor="confirmPassword" className={labelClass}>
                  Repeat the password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  placeholder="Confirm Password"
                  value={values.confirmPassword}
                  onChange={setField("confirmPassword")}
                  autoComplete="new-password"
                  aria-invalid={fieldErrors.confirmPassword ? true : undefined}
                  className={fieldClass(Boolean(fieldErrors.confirmPassword))}
                />
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 mb-0 text-sm text-red-800">
                    {fieldErrors.confirmPassword}
                  </p>
                )}
              </div>
            )}

            {isLogin && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <label
                  htmlFor="rememberMe"
                  className="flex cursor-pointer items-center gap-2 text-sm text-ink"
                >
                  <input
                    type="checkbox"
                    id="rememberMe"
                    className="h-4 w-4 accent-ink"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  Remember me
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm text-ink underline decoration-gold underline-offset-4"
                >
                  Forget your password?
                </Link>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full cursor-pointer rounded-md border-2 border-ink bg-ink py-3 text-base font-bold text-cream transition-colors hover:bg-night hover:text-on-night hover:text-on-night disabled:opacity-60"
            >
              {submitting
                ? isLogin
                  ? "Signing in…"
                  : "Creating account…"
                : isLogin
                  ? "Login"
                  : "Sign Up"}
            </button>
          </form>

          {googleBlock(isLogin ? "continue_with" : "signup_with")}

          {!isLogin && (
            <p className="mt-7 mb-0 text-xs leading-relaxed text-muted">
              By creating an account you agree to the store keeping your order
              details so you can track them later.
            </p>
          )}
        </div>
      )}
    </AuthShell>
  );
}

export default LoginPage;
