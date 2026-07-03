# GELA LMS — Interactive Behaviors (Primary School Focus)

This document defines the hover states, transition animations, and page interactions for the GELA LMS, optimized to be engaging and easy for primary school children.

---

## 1. Sidebar & Mobile Nav Navigation
*   **Behavior:**
    *   **Desktop:** The vertical sidebar is fixed. Active items have a solid Gela Green (`#72bf44`) background with white text and a gold left border. Unselected items transition smoothly on hover (scale up by `1.02` with a light green background).
    *   **Mobile:** The bottom nav bar is sticky. Active items show a floating gold dot underneath the icon.
    *   **Transition:** `all 0.2s ease-in-out` on hover and page switch.

---

## 2. Course Cards Hover & Selection
*   **Behavior:**
    *   When the mouse hovers over a course card:
        *   The card raises slightly (`translateY(-4px)`) and gains a soft shadow (`box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1)`).
        *   The progress bar animate-pulses with a soft glow.
    *   **Target size:** Course cards have a minimum width of `280px` on desktop and scale to full-width on mobile. Touch targets are large (entire card is clickable).
    *   **Transition:** `transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)` (elastic effect to make it feel playful).

---

## 3. Lesson Cards & Progress Badges
*   **Behavior:**
    *   Completed lessons show a large, solid green checkmark (`bg-primary text-white p-1 rounded-full`) or a gold star.
    *   Clicking a lesson card opens the lesson content with a slide-in transition from the right (`transform: translateX(0)` from `translateX(100%)`).
    *   The progress bar updates dynamically. When a lesson is marked complete, the progress bar uses a width transition `transition: width 0.8s ease-out` with a confetti overlay if progress hits `100%`.

---

## 4. Interactive Quizzes & Timers
*   **Behavior:**
    *   **Timer widget:** Displays a large digital timer (e.g. `15:00`). If remaining time is under `2 minutes`, the text turns red and has a soft breathing pulse animation (`scale: 0.98` to `1.02` using keyframes).
    *   **Question navigation:** A grid of question numbers. Clicking a number scrolls smoothly (`scroll-behavior: smooth`) to the question card. Answer choices are large buttons. When selected, the background turns light green with a check icon.

---

## 5. Responsive Layout Breakpoints
*   **Desktop (1024px and above):** 2-column layout. Left is main content, right is widgets (Calendar, Timeline, Manual guides). Sidebar is visible.
*   **Tablet (768px - 1023px):** 1-column layout. Sidebar collapses to a top-left hamburger menu. Widgets stack below the main content.
*   **Mobile (below 768px):** 1-column layout. Sidebar disappears, bottom navigation bar becomes visible. Buttons and touch targets are full-width.
