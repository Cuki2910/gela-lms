import Image from "next/image";

export default function LoginPage() {
  return (
    <div
      className="h-screen w-full flex flex-col items-center bg-cover bg-no-repeat overflow-hidden md:overflow-hidden"
      style={{ backgroundImage: "url('/images/upper_background2.png')" }}
    >
      {/* Main grid — exactly viewport height on desktop */}
      <div className="w-full max-w-[1440px] grid grid-rows-[40%_60%] h-screen md:h-screen overflow-y-auto md:overflow-hidden">
        {/* Upper section — orange header with illustrations */}
        <div
          className="w-full bg-cover bg-no-repeat"
          style={{
            backgroundColor: "#fbaf41",
            backgroundImage: "url('/images/Login_GUI_Big.png')",
          }}
        >
          {/* Logo + EMG online */}
          <div className="grid grid-cols-[71px_auto] gap-[18px] items-center px-8 py-8 md:px-[57px] md:py-[47px]">
            <Image
              src="/images/logo_emg.svg"
              alt="EMG Logo"
              width={71}
              height={71}
            />
            <div className="text-[36px] font-medium leading-[54px] font-[family-name:var(--font-poppins)]">
              <span className="text-white">EMG</span>
              <span className="text-[#1b1d21]">online</span>
            </div>
          </div>
        </div>

        {/* Lower section */}
        <div
          className="w-full bg-cover bg-no-repeat relative grid grid-cols-1 md:grid-cols-2 gap-2"
          style={{ backgroundImage: "url('/images/lower_background.png')" }}
        >
          {/* Left — Logo + Welcome text */}
          <div className="flex flex-col items-center md:items-start mt-8 md:mt-[100px] mx-auto md:ml-[80px] md:mr-0 px-4 md:px-0">
            <Image
              src="/images/logo.png"
              alt="EMG Chain Logo"
              width={236}
              height={113}
              className="w-[180px] md:w-[236px] h-auto"
            />
            <h2 className="text-[28px] md:text-[40px] font-semibold leading-[1.5] text-[#292638] mt-2 text-center md:text-left">
              Welcome to EMG Education
            </h2>
            <p className="text-[18px] md:text-[24px] text-[#7c7a84] leading-[36px] text-center md:text-left">
              Your Bridge to International Success
            </p>
          </div>

          {/* Right — Login card */}
          <div className="relative z-[5] flex justify-center md:block px-4 md:px-0">
            <div
              className="bg-white rounded-[35px] border border-[#f9a811] p-8 md:p-12 w-full max-w-[450px] mb-8 md:absolute md:top-[-200px] md:right-16"
              style={{
                boxShadow: "rgba(0, 23, 69, 0.04) 0px 24px 56px 0px",
                borderWidth: "0.8px",
              }}
            >
              {/* Welcome Back heading */}
              <h1 className="font-[family-name:var(--font-poppins)] text-[28px] md:text-[30px] font-normal leading-[36px] tracking-[0.64px] text-[#fb7136] mb-2">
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
                    className="w-full h-[56px] bg-[#eeeded] rounded-[25px] px-4 text-[18px] text-[#495057] border-none outline-none focus:ring-2 focus:ring-[#fbaf41]/50"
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
                    className="w-full h-[56px] bg-[#eeeded] rounded-[25px] px-4 text-[18px] text-[#495057] border-none outline-none focus:ring-2 focus:ring-[#fbaf41]/50"
                  />
                </div>

                {/* Login button */}
                <div className="flex justify-center pt-4">
                  <button
                    type="submit"
                    className="font-[family-name:var(--font-poppins)] text-[18px] text-white bg-[#fbaf41] hover:bg-[#f9a811] rounded-[15px] px-[60px] py-[20px] cursor-pointer transition-colors"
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
                    href="#"
                    className="text-[#fbaf41] font-semibold hover:underline"
                  >
                    this link
                  </a>
                </p>
                <p className="mt-1">Login support: (028) 3930 8010</p>
                <p>Email: lms-support@emg.vn</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
