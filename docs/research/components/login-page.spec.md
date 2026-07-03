# LoginPage Specification

## Overview
- **Target file:** `src/app/page.tsx`
- **Screenshot:** `docs/design-references/login-desktop-1440.png`
- **Interaction model:** Static (form submission only)

## Page Structure
Full-viewport login page with:
1. **page-wrapper** — full background (upper_background2.png, bg cover), flex column, center items
2. **login-page-div** — grid layout, maxWidth 1440px
   - **upper-page-div** — orange header bar with EMG logo + "EMG online" text, bg: Login_GUI_Big.png
   - **lower-page-div** — grid 2 columns, bg: lower_background.png
     - **logo-title-div** — left side: chain logo + welcome text + slogan
     - **login-container-div** — right side: white card with form (absolutely positioned, overlaps upper)

## Computed Styles

### page-wrapper (#page-wrapper)
- background: url(upper_background2.png) cover
- display: flex, flexDirection: column, alignItems: center
- width: 100%, height: 100vh

### upper-page-div
- backgroundColor: rgb(251, 175, 65) / #fbaf41
- background-image: url(Login_GUI_Big.png), background-size: cover
- height: ~40% of page

### logo-div (inside upper)
- display: grid, gridTemplateColumns: 71px auto, gap: 18px, alignItems: center
- padding: 47px 57px

### EMG logo img
- width: 71px, height: 71px (logo_emg.svg)

### emg-title
- fontSize: 36px, fontWeight: 500, lineHeight: 54px
- "EMG" span: color: white
- "online" span: color: rgb(27, 29, 33) / #1b1d21

### lower-page-div
- display: grid, gridTemplateColumns: 1fr 1fr, gap: 8px
- background: url(lower_background.png) cover
- position: relative

### logo-title-div
- margin: 100px 0 0 80px
- Contains: logo.png (width: 236px) + welcome text + slogan

### welcome-title
- fontSize: 40px, fontWeight: 600, color: rgb(41, 38, 56) / #292638
- lineHeight: 60px
- Text: "Welcome to EMG Education"

### slogan-title
- fontSize: 24px, fontWeight: 400, color: rgb(124, 122, 132) / #7c7a84
- lineHeight: 36px
- Text: "Your Bridge to International Success"

### login-container (white card)
- backgroundColor: white
- padding: 48px
- maxWidth: 450px, borderRadius: 35px
- border: 0.8px solid rgb(249, 168, 17) / #f9a811
- boxShadow: rgba(0, 23, 69, 0.04) 0px 24px 56px 0px
- position: absolute, top: -200px, right: 64px

### login H1 "Welcome Back"
- fontFamily: Poppins
- fontSize: 30px, fontWeight: 400, lineHeight: 36px, letterSpacing: 0.64px
- color: rgb(251, 113, 54) / #fb7136
- "Back" span: fontWeight: 700 (bold, darker)

### login-heading-guide
- fontSize: 14px, fontWeight: 400, color: rgb(141, 147, 161) / #8d93a1
- lineHeight: 21px, letterSpacing: 0.28px
- Text: "Enter your username and password to login to your account."

### Inputs (username, password)
- fontSize: 18.2px, fontWeight: 400
- backgroundColor: rgb(238, 237, 237) / #eeeded
- padding: 8px 16px, height: 56px
- borderRadius: 25px, border: none
- color: rgb(73, 80, 87) for text
- placeholder: "Username" / "Password"

### Login button
- fontFamily: Poppins
- fontSize: 18.2px, fontWeight: 400
- backgroundColor: rgb(251, 175, 65) / #fbaf41
- color: white
- padding: 20px 60px
- borderRadius: 15px
- width: 190px, centered (margin auto)
- cursor: pointer

### Forgot password section
- textAlign: center
- "Forgot password, click" + "this link" (color: #fbaf41, fontWeight: 600)
- "Login support: (028) 3930 8010"
- "Email: lms-support@emg.vn"

## Responsive Behavior
- **Desktop (1440px):** 2-column grid, login card overlaps upper section
- **Mobile (390px):** single column stack, login card below content, no absolute positioning, full width
  - upper-page-div: single row, smaller
  - lower-page-div: single column  
  - logo-title-div: centered text, smaller margins
  - login-container: relative position, full width, no right offset

## Assets
- `/images/upper_background2.png` — full page orange background
- `/images/Login_GUI_Big.png` — upper section with illustrations
- `/images/lower_background.png` — lower section watermark pattern
- `/images/logo_emg.svg` — EMG circle logo (71x71)
- `/images/logo.png` — chain/link logo (236x113)
