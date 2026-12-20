import { useContext, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import axios from "axios";
import { AuthContext } from "../context/AuthContext";
import { toast } from "react-toastify";

export default function Signup() {
  const navigate = useNavigate();
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const { storeTokenInLS, isLoggedIn, isLoadingUser, user } =
    useContext(AuthContext);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [payload, setPayload] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    adminSignupKey: "",
  });

  const handleChange = (e) => {
    setPayload({ ...payload, [e.target.name]: e.target.value });
    setErrors((previous) => ({
      ...previous,
      [e.target.name]: "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/register`,
        payload,
      );
      storeTokenInLS(response.data.token);
      navigate("/admin");
      toast.success(response.data.message || "Registration successful!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong!");
      if (error.response?.data?.errors) {
        const validationErrors = {};
        error.response.data.errors.forEach((err) => {
          validationErrors[err.path] = err.msg;
        });
        setErrors(validationErrors);
      }
    } finally {
      setLoading(false);
    }
  };

  if (isLoggedIn && isLoadingUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#7F88A2] text-white">
        Checking administrator access...
      </div>
    );
  }
  if (isLoggedIn && user) {
    return user.is_admin ? (
      <Navigate to="/admin" replace />
    ) : (
      <Navigate to="/logout" replace />
    );
  }

  return (
    <div className="min-h-screen bg-[#7F88A2] flex items-center justify-center p-6">
      <div className="w-full max-w-6xl overflow-hidden rounded-[36px] bg-white p-3 shadow-[0_30px_80px_rgba(0,0,0,0.15)]">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div className="hidden h-full lg:block">
            <img
              src="/authPageImg.avif"
              alt="Gym"
              className="h-full w-full rounded-[30px] object-cover"
            />
          </div>

          <div className="flex flex-col justify-center px-6 py-8 sm:px-8 lg:px-12 lg:py-10">
            <h1 className="text-5xl font-semibold tracking-tight text-black">
              Create Account
            </h1>
            <p className="mt-2 text-[15px] text-gray-500">
              Set up your administrator account.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="firstName"
                    className="text-sm font-medium"
                  >
                    First Name
                  </label>
                  <input
                    id="firstName"
                    name="firstName"
                    autoComplete="given-name"
                    placeholder="Enter your first name"
                    required
                    value={payload.firstName}
                    onChange={handleChange}
                    className="mt-2 h-12 w-full rounded-full border border-gray-200 px-5 text-sm outline-none transition-all placeholder:text-gray-400 focus:border-black focus:ring-4 focus:ring-black/5"
                  />
                  {errors.firstName && (
                    <p className="mt-1 text-sm text-red-500">
                      {errors.firstName}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="lastName" className="text-sm font-medium">
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    name="lastName"
                    autoComplete="family-name"
                    placeholder="Enter your last name"
                    required
                    value={payload.lastName}
                    onChange={handleChange}
                    className="mt-2 h-12 w-full rounded-full border border-gray-200 px-5 text-sm outline-none transition-all placeholder:text-gray-400 focus:border-black focus:ring-4 focus:ring-black/5"
                  />
                  {errors.lastName && (
                    <p className="mt-1 text-sm text-red-500">
                      {errors.lastName}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="email" className="text-sm font-medium">
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  required
                  value={payload.email}
                  onChange={handleChange}
                  className="mt-2 h-12 w-full rounded-full border border-gray-200 px-5 text-sm outline-none transition-all placeholder:text-gray-400 focus:border-black focus:ring-4 focus:ring-black/5"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-500">{errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Create a password"
                    required
                    minLength={6}
                    value={payload.password}
                    onChange={handleChange}
                    className="h-12 w-full rounded-full border border-gray-200 px-5 pr-12 text-sm outline-none transition-all placeholder:text-gray-400 focus:border-black focus:ring-4 focus:ring-black/5"
                  />
                  {showPassword ? (
                    <EyeOff
                      size={18}
                      className="absolute right-5 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400"
                      onClick={() => setShowPassword(false)}
                    />
                  ) : (
                    <Eye
                      size={18}
                      className="absolute right-5 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400"
                      onClick={() => setShowPassword(true)}
                    />
                  )}
                </div>
                {errors.password && (
                  <p className="mt-1 text-sm text-red-500">{errors.password}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="adminSignupKey"
                  className="text-sm font-medium"
                >
                  Administrator Signup Key
                </label>
                <input
                  id="adminSignupKey"
                  name="adminSignupKey"
                  type="password"
                  autoComplete="off"
                  placeholder="Enter your signup key"
                  required
                  value={payload.adminSignupKey}
                  onChange={handleChange}
                  className="mt-2 h-12 w-full rounded-full border border-gray-200 px-5 text-sm outline-none transition-all placeholder:text-gray-400 focus:border-black focus:ring-4 focus:ring-black/5"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-full bg-black text-sm font-medium text-white transition hover:bg-neutral-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-500">
              Already have an account?{" "}
              <Link
                to="/"
                className="font-medium text-black underline underline-offset-4"
              >
                Log in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
