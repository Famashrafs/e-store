import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";

function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="login-bg relative min-h-screen flex justify-center items-center">
      {/* SVG animated wave background */}
      <svg
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        className="fixed top-0 left-0 w-full h-full z-[-1] block"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="bg">
            <stop offset="0%" style={{ stopColor: "rgb(42, 9, 41)" }} />
            <stop offset="50%" style={{ stopColor: "rgb(105, 36, 108)" }} />
            <stop offset="100%" style={{ stopColor: "rgb(0, 0, 0)" }} />
          </linearGradient>
          <path
            id="wave"
            fill="url(#bg)"
            d="M-363.852,502.589c0,0,236.988-41.997,505.475,0 s371.981,38.998,575.971,0s293.985-39.278,505.474,5.859s493.475,48.368,716.963-4.995v560.106H-363.852V502.589z"
          />
        </defs>
        <g>
          <use xlinkHref="#wave" opacity=".3">
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="10s"
              calcMode="spline"
              values="270 230; -334 180; 270 230"
              keyTimes="0; .5; 1"
              keySplines="0.42, 0, 0.58, 1.0;0.42, 0, 0.58, 1.0"
              repeatCount="indefinite"
            />
          </use>
          <use xlinkHref="#wave" opacity=".6">
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="8s"
              calcMode="spline"
              values="-270 230;243 220;-270 230"
              keyTimes="0; .6; 1"
              keySplines="0.42, 0, 0.58, 1.0;0.42, 0, 0.58, 1.0"
              repeatCount="indefinite"
            />
          </use>
          <use xlinkHref="#wave" opacity=".9">
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="6s"
              calcMode="spline"
              values="0 230;-140 200;0 230"
              keyTimes="0; .4; 1"
              keySplines="0.42, 0, 0.58, 1.0;0.42, 0, 0.58, 1.0"
              repeatCount="indefinite"
            />
          </use>
        </g>
      </svg>

      {/* login body */}
      <div className="relative flex w-[90vw] max-w-[845px] justify-center mx-auto shadow-2xl bg-white rounded-lg overflow-hidden">
        {/* left background panel */}
        <div
          className="hidden md:block bg-cover bg-center w-[45%]"
          style={{ backgroundImage: "url(/img/login-background.png)" }}
        >
          <Link to="/" className="block pt-12 text-center">
            <img src="/img/logoWhite.png" alt="logo" className="mx-auto w-[120px]" />
          </Link>
        </div>

        {/* toggle button */}
        <button
          onClick={() => setIsLogin((l) => !l)}
          className="h-12 w-[100px] bg-gradient-to-r from-[#ad1cb1] to-[#46a3c7] absolute rounded-[25px] z-10 cursor-pointer border-none flex items-center"
          style={{
            top: "25px",
            right: isLogin ? "25px" : "135px",
            transition: "right 0.5s ease",
          }}
        >
          <span
            className="block w-10 h-10 border-[3px] border-white rounded-full mx-0.5 my-0.5 transition-transform duration-500"
            style={{
              transform: isLogin ? "translateX(2px)" : "translateX(55px)",
            }}
          />
        </button>

        {/* forms container */}
        <div className="flex w-full md:w-[55%]">
          {/* login form */}
          {isLogin ? (
            <form
              className="flex flex-col bg-gray-300 p-3 md:px-8 md:py-5 w-full"
              onSubmit={(e) => {
                e.preventDefault();
                window.location.href = "/";
              }}
            >
              <h1 className="text-3xl font-bold mb-6 text-black">Login</h1>
              <input
                type="email"
                placeholder="Email"
                className="bg-transparent border-b-2 border-black p-2.5 my-2.5 text-lg text-black focus:outline-none placeholder-black"
              />
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  className="bg-transparent border-b-2 border-black p-2.5 my-2.5 text-lg text-black w-full focus:outline-none placeholder-black"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-5 bg-transparent border-none cursor-pointer text-black"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <div className="flex items-center gap-2 my-5 text-black">
                <input type="checkbox" id="rememberMe" className="w-4 h-4" />
                <label htmlFor="rememberMe" className="text-lg">
                  Remember me
                </label>
              </div>
              <input
                type="submit"
                value="Login"
                className="bg-black border-2 border-black py-2.5 px-4 rounded-md text-white font-bold text-lg cursor-pointer"
              />

              <div className="flex flex-col gap-3 mt-5">
                <a
                  href="/"
                  className="bg-[#1e67cf] text-white flex items-center justify-center p-3.5 rounded-md gap-2.5 no-underline hover:bg-white hover:text-black transition-all"
                >
                  <img src="/img/google.png" alt="" className="w-5 h-5" />
                  Login using Google
                </a>
                <a
                  href="/"
                  className="bg-[#4267b2] text-white flex items-center justify-center p-3.5 rounded-md gap-2.5 no-underline hover:bg-white hover:text-black transition-all"
                >
                  <img src="/img/facelogo.png" alt="" className="w-5 h-5" />
                  Login using Facebook
                </a>
              </div>

              <div className="flex flex-col mt-6 gap-1 text-black">
                <Link to="/login" className="text-sm">
                  Forget your password?
                </Link>
                <a
                  href="#"
                  className="text-sm cursor-pointer"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsLogin(false);
                  }}
                >
                  Don't have an account? Sign up
                </a>
              </div>
            </form>
          ) : (
            /* signup form */
            <form
              className="flex flex-col bg-gray-300 p-3 md:px-8 md:py-5 w-full"
              onSubmit={(e) => {
                e.preventDefault();
                window.location.href = "/";
              }}
            >
              <h1 className="text-3xl font-bold mb-6 text-black">Sign Up</h1>
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="First Name"
                  className="bg-transparent border-b-2 border-black p-2.5 my-2.5 text-lg text-black w-1/2 focus:outline-none placeholder-black"
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  className="bg-transparent border-b-2 border-black p-2.5 my-2.5 text-lg text-black w-1/2 focus:outline-none placeholder-black"
                />
              </div>
              <input
                type="email"
                placeholder="Email"
                className="bg-transparent border-b-2 border-black p-2.5 my-2.5 text-lg text-black focus:outline-none placeholder-black"
              />
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  className="bg-transparent border-b-2 border-black p-2.5 my-2.5 text-lg text-black w-full focus:outline-none placeholder-black"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-5 bg-transparent border-none cursor-pointer text-black"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <input
                type="password"
                placeholder="Confirm Password"
                className="bg-transparent border-b-2 border-black p-2.5 my-2.5 text-lg text-black focus:outline-none placeholder-black"
              />
              <input
                type="submit"
                value="Sign Up"
                className="bg-black border-2 border-black py-2.5 px-4 rounded-md text-white font-bold text-lg cursor-pointer"
              />

              <div className="flex gap-4 mt-4">
                <a
                  href="/"
                  className="bg-[#1e67cf] text-white flex items-center justify-center p-3 px-6 rounded-md gap-2 no-underline hover:bg-white hover:text-black transition-all text-sm"
                >
                  <img src="/img/google.png" alt="" className="w-5 h-5" />
                  Google
                </a>
                <a
                  href="/"
                  className="bg-[#4267b2] text-white flex items-center justify-center p-3 px-6 rounded-md gap-2 no-underline hover:bg-white hover:text-black transition-all text-sm"
                >
                  <img src="/img/facelogo.png" alt="" className="w-5 h-5" />
                  Facebook
                </a>
              </div>

              <div className="flex flex-col mt-5 text-black">
                <a
                  href="#"
                  className="text-sm cursor-pointer"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsLogin(true);
                  }}
                >
                  Already have an account? Login
                </a>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default LoginPage;