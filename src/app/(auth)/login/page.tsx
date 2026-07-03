import Image from "next/image";

export default function LoginPage() {
  return (
    <div
      className="h-screen w-full flex flex-col items-center bg-cover bg-no-repeat overflow-hidden md:overflow-hidden"
      style={{ background: "linear-gradient(135deg, #e8f5e1 0%, #ccebba 100%)" }}
    >
      {/* Main grid — exactly viewport height on desktop */}
      <div className="w-full max-w-[1440px] grid grid-rows-[40%_60%] h-screen md:h-screen overflow-y-auto md:overflow-hidden">
        {/* Upper section — green header with logo */}
        <div
          className="w-full bg-cover bg-no-repeat flex items-center"
          style={{
            backgroundColor: "#72bf44",
            backgroundImage: "linear-gradient(135deg, #72bf44 0%, #5ea338 100%)",
          }}
        >
          {/* Logo + GELA online */}
          <div className="grid grid-cols-[100px_auto] gap-[18px] items-center px-8 py-8 md:px-[57px] md:py-[47px]">
            <div className="bg-white p-2 rounded-xl flex items-center justify-center shadow-md">
              <Image
                src="/images/logo.png"
                alt="GELA Logo"
                width={80}
                height={43}
                className="w-auto h-auto"
              />
            </div>
            <div className="text-[36px] font-medium leading-[54px] font-[family-name:var(--font-poppins)]">
              <span className="text-white">GELA</span>
              <span className="text-[#1b1d21] font-bold ml-1">online</span>
            </div>
          </div>
        </div>

        {/* Lower section */}
        <div
          className="w-full bg-cover bg-no-repeat relative grid grid-cols-1 md:grid-cols-2 gap-2"
          style={{ background: "transparent" }}
        >
          {/* Left — Logo + Welcome text */}
          <div className="flex flex-col items-center md:items-start mt-8 md:mt-[100px] mx-auto md:ml-[80px] md:mr-0 px-4 md:px-0">
            <Image
              src="/images/logo.png"
              alt="GELA Logo"
              width={236}
              height={113}
              className="w-[180px] md:w-[236px] h-auto"
            />
            <h2 className="text-[28px] md:text-[40px] font-semibold leading-[1.5] text-[#292638] mt-4 text-center md:text-left">
              Welcome to GELA Education
            </h2>
            <p className="text-[18px] md:text-[24px] text-[#7c7a84] leading-[36px] text-center md:text-left mt-1">
              Your Bridge to International Success
            </p>
          </div>

          {/* Right — Login card */}
          <div className="relative z-[5] flex justify-center md:block px-4 md:px-0">
            <div
              className="bg-white rounded-[35px] border border-[#72bf44] p-8 md:p-12 w-full max-w-[450px] mb-8 md:absolute md:top-[-200px] md:right-16"
              style={{
                boxShadow: "rgba(0, 23, 69, 0.04) 0px 24px 56px 0px",
                borderWidth: "0.8px",
              }}
            >
              {/* Welcome Back heading */}
              <h1 className="font-[family-name:var(--font-poppins)] text-[28px] md:text-[30px] font-normal leading-[36px] tracking-[0.64px] text-[#72bf44] mb-2">
                Welcome{" "}
                <span className="font-bold text-[#292638]">Back</span>
              </h1>

              {/* Subtitle */}
              <p className="text-[14px] leading-[21px] tracking-[0.28px] text-[#8d93a1] mb-8">
                Enter your username and password to login to your account.
              </p>

              {/* Form */}
              <form className="space-y-4">
                <div>
                  <label htmlFor="username" className="sr-only">
                    Username
                  </label>
                  <input
                    type="text"
                    id="username"
                    name="username"
                    placeholder="Username"
                    autoComplete="username"
                    className="w-full h-[56px] bg-[#eeeded] rounded-[25px] px-4 text-[18px] text-[#495057] border-none outline-none focus:ring-2 focus:ring-[#72bf44]/50"
                  />
                </div>
                <div>
                  <label htmlFor="password" className="sr-only">
                    Password
                  </label>
                  <input
                    type="password"
                    id="password"
                    name="password"
                    placeholder="Password"
                    autoComplete="current-password"
                    className="w-full h-[56px] bg-[#eeeded] rounded-[25px] px-4 text-[18px] text-[#495057] border-none outline-none focus:ring-2 focus:ring-[#72bf44]/50"
                  />
                </div>

                {/* Login button */}
                <div className="flex justify-center pt-4">
                  <button
                    type="submit"
                    className="font-[family-name:var(--font-poppins)] text-[18px] text-white bg-[#72bf44] hover:bg-[#5ea338] rounded-[15px] px-[60px] py-[20px] cursor-pointer transition-colors"
                  >
                    Login
                  </button>
                </div>
              </form>

              {/* Forgot password + support */}
              <div className="text-center mt-6 text-[14px] leading-[21px] tracking-[0.28px]">
                <p>
                  Forgot password, click{" "}
                  <a
                    href="/forgot-password"
                    className="text-[#72bf44] font-semibold hover:underline"
                  >
                    this link
                  </a>
                </p>
                <p className="mt-2 font-medium">Login support: 028 3836 1663</p>
                <p>Email: info@gela.edu.vn</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
