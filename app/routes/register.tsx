import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../lib/auth";

export default function Register() {
  const { register, user, ready } = useAuth();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && user) navigate("/feed", { replace: true });
  }, [ready, user, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== repeat) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (!agree) {
      setError("Please accept the terms & conditions.");
      return;
    }

    setSubmitting(true);
    try {
      await register({ firstName, lastName, email, password });
      navigate("/feed", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  const field = (
    label: string,
    type: string,
    value: string,
    onChange: (v: string) => void,
  ) => (
    <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
      <div className="_social_registration_form_input _mar_b14">
        <label className="_social_registration_label _mar_b8">{label}</label>
        <input
          type={type}
          className="form-control _social_registration_input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
        />
      </div>
    </div>
  );

  return (
    <AuthLayout
      variant="_social_registration_wrapper"
      illustrationSide="left"
      illustration={
        <div className="_social_registration_right">
          <div className="_social_registration_right_image">
            <img src="/assets/images/registration.png" alt="Register" />
          </div>
          <div className="_social_registration_right_image_dark">
            <img src="/assets/images/registration1.png" alt="Register" />
          </div>
        </div>
      }
    >
      <div className="_social_registration_content">
        <div className="_social_registration_right_logo _mar_b28">
          <img src="/assets/images/logo.svg" alt="Buddy Script" className="_right_logo" />
        </div>
        <p className="_social_registration_content_para _mar_b8">Get Started Now</p>
        <h4 className="_social_registration_content_title _titl4 _mar_b50">
          Registration
        </h4>

        <button type="button" className="_social_registration_content_btn _mar_b40">
          <img src="/assets/images/google.svg" alt="" className="_google_img" />{" "}
          <span>Register with google</span>
        </button>
        <div className="_social_registration_content_bottom_txt _mar_b40">
          <span>Or</span>
        </div>

        <form className="_social_registration_form" onSubmit={handleSubmit}>
          <div className="row">
            {field("First name", "text", firstName, setFirstName)}
            {field("Last name", "text", lastName, setLastName)}
            {field("Email", "email", email, setEmail)}
            {field("Password", "password", password, setPassword)}
            {field("Repeat Password", "password", repeat, setRepeat)}
          </div>

          <div className="row">
            <div className="col-lg-12 col-xl-12 col-md-12 col-sm-12">
              <div className="form-check _social_registration_form_check">
                <input
                  className="form-check-input _social_registration_form_check_input"
                  type="checkbox"
                  id="agreeTerms"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                />
                <label
                  className="form-check-label _social_registration_form_check_label"
                  htmlFor="agreeTerms"
                >
                  I agree to terms &amp; conditions
                </label>
              </div>
            </div>
          </div>

          {error && <p className="_form_error">{error}</p>}

          <div className="row">
            <div className="col-lg-12 col-md-12 col-xl-12 col-sm-12">
              <div className="_social_registration_form_btn _mar_t40 _mar_b60">
                <button
                  type="submit"
                  className="_social_registration_form_btn_link _btn1"
                  disabled={submitting}
                >
                  {submitting ? "Creating account..." : "Register now"}
                </button>
              </div>
            </div>
          </div>
        </form>

        <div className="row">
          <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
            <div className="_social_registration_bottom_txt">
              <p className="_social_registration_bottom_txt_para">
                Already have an account? <Link to="/login">Login</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
