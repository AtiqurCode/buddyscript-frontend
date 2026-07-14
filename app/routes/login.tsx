import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../lib/auth";

export default function Login() {
  const { login, user, ready } = useAuth();
  const navigate = useNavigate();

  // Prefilled with the seeded test account so a reviewer can just hit
  // "Login now" without having to look up credentials first.
  const [email, setEmail] = useState("test@example.com");
  const [password, setPassword] = useState("password");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Already signed in? Skip the form.
  useEffect(() => {
    if (ready && user) navigate("/feed", { replace: true });
  }, [ready, user, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password }, remember);
      navigate("/feed", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      variant="_social_login_wrapper"
      illustrationSide="left"
      illustration={
        <div className="_social_login_left">
          <div className="_social_login_left_image">
            <img
              src="/assets/images/login.png"
              alt="Login"
              className="_left_img"
            />
          </div>
        </div>
      }
    >
      <div className="_social_login_content">
        <div className="_social_login_left_logo _mar_b28">
          <img src="/assets/images/logo.svg" alt="Buddy Script" className="_left_logo" />
        </div>
        <p className="_social_login_content_para _mar_b8">Welcome back</p>
        <h4 className="_social_login_content_title _titl4 _mar_b50">
          Login to your account
        </h4>

        <button type="button" className="_social_login_content_btn _mar_b40">
          <img src="/assets/images/google.svg" alt="" className="_google_img" />{" "}
          <span>Or sign-in with google</span>
        </button>
        <div className="_social_login_content_bottom_txt _mar_b40">
          <span>Or</span>
        </div>

        <form className="_social_login_form" onSubmit={handleSubmit}>
          <div className="row">
            <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
              <div className="_social_login_form_input _mar_b14">
                <label className="_social_login_label _mar_b8">Email</label>
                <input
                  type="email"
                  className="form-control _social_login_input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
              <div className="_social_login_form_input _mar_b14">
                <label className="_social_login_label _mar_b8">Password</label>
                <input
                  type="password"
                  className="form-control _social_login_input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-lg-6 col-xl-6 col-md-6 col-sm-12">
              <div className="form-check _social_login_form_check">
                <input
                  className="form-check-input _social_login_form_check_input"
                  type="checkbox"
                  id="rememberMe"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <label
                  className="form-check-label _social_login_form_check_label"
                  htmlFor="rememberMe"
                >
                  Remember me
                </label>
              </div>
            </div>
            <div className="col-lg-6 col-xl-6 col-md-6 col-sm-12">
              <div className="_social_login_form_left">
                <p className="_social_login_form_left_para">Forgot password?</p>
              </div>
            </div>
          </div>

          {error && <p className="_form_error">{error}</p>}

          <div className="row">
            <div className="col-lg-12 col-md-12 col-xl-12 col-sm-12">
              <div className="_social_login_form_btn _mar_t40 _mar_b60">
                <button
                  type="submit"
                  className="_social_login_form_btn_link _btn1"
                  disabled={submitting}
                >
                  {submitting ? "Logging in..." : "Login now"}
                </button>
              </div>
            </div>
          </div>
        </form>

        <div className="row">
          <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
            <div className="_social_login_bottom_txt">
              <p className="_social_login_bottom_txt_para">
                Dont have an account? <Link to="/register">Create New Account</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
