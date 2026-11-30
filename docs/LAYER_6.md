# Layer 6: UI Design System & Accessibility (`src/components/ui/`)

## 1. Overview
Layer 6 establishes SARA's design system and elder-first accessibility architecture. Following the **Scope Lock**, Layer 6 owns `src/components/ui/`, the Tailwind theme extensions, and the `/design-check` route. It builds zero domain screens or business logic, delivering pure, reusable, WCAG AA compliant visual primitives.

---

## 2. Visual Palette & Senior Ergonomics

- **Calm, Premium Aesthetic**: Replaces generic admin dashboards with a serene, dignified aesthetic tailored for Indian senior citizens (60+).
  - **Refined Navy (`#0B192C`, `#14253D`)**: Authoritative, reassuring primary background for high-contrast action items.
  - **Warm White (`#FAF9F6`, `#FFFFFF`)**: Soft paper-tone surface reducing visual glare.
  - **Subtle Violet (`#6D28D9`, `#EDE9FE`)**: Gentle, distinguished accent for active states, focus outlines, and sliders.
- **Strict Accessibility Standards**:
  - **Base Typography**: 20px–24px scalable base text driven by the `--sara-base-font-size` CSS variable.
  - **Touch Targets**: Minimum $56 \times 56\text{px}$ across all interactive buttons, toggles, and dropdowns.
  - **WCAG AA Contrast**: Rigorous color contrast on text and status indicators.
  - **High-Visibility Focus Rings**: Consistent 3px solid violet outline with 3px offset (`:focus-visible`).
  - **Motion Sensitivity**: Strictly obeys `prefers-reduced-motion: reduce` by disabling ping, spin, and scale transitions.

---

## 3. Exported Components (`src/components/ui/`)

1. **`Button` (`Button.tsx`)**:
   - Variants: `primary` (navy), `secondary` (warm border), `danger` (crimson).
   - Enforces touch targets $\ge 56\text{px}$ and bold readable text.
2. **`MicButton` (`MicButton.tsx`)**:
   - 4 discrete states: `idle`, `listening` (breathing pulse), `processing` (spinner), `speaking` (audio waves).
   - Extra-large touch target ($96\text{px} \times 96\text{px}$ or $128\text{px} \times 128\text{px}$).
   - Clear, dynamic ARIA live labels.
3. **`StatusBadge` (`StatusBadge.tsx`)**:
   - Supports `Pending`, `Running`, `AwaitingApproval`, `Completed`, `Failed`, and `Cancelled`.
   - **Never relies on color alone**: Every badge renders a distinct SVG icon and text label simultaneously.
4. **`DemoModeBadge` (`DemoModeBadge.tsx`)**:
   - Prominent, reassuring pill confirming simulated mode and zero real phone/message billing.
5. **`Card` (`Card.tsx`)**:
   - Warm-white container with gentle borders and accessible padding.
6. **`Modal` (`Modal.tsx`)**:
   - Accessible dialog with backdrop blur, `aria-modal="true"`, escape key capture, and prominent confirm/cancel buttons.
7. **`ProgressBar` (`ProgressBar.tsx`)**:
   - ARIA progressbar with percentage readout and high-contrast violet bar.
8. **`TaskRow` (`TaskRow.tsx`)**:
   - Action item row displaying semantic action icons (phone, WhatsApp, camera, email), task title, description, and status badge.
9. **`LanguageSelect` (`LanguageSelect.tsx`)**:
   - Accessible dropdown covering Hindi, English, Kannada, Tamil, Telugu, Marathi, and Bengali.
10. **`Toggle` (`Toggle.tsx`)**:
    - High-contrast switch with `role="switch"` and minimum $56\text{px}$ touch target.
11. **`Slider` (`Slider.tsx`)**:
    - Range input with large thumb for seniors with motor tremors, value badges, and min/max labels.
12. **`Toast` (`Toast.tsx`)**:
    - Accessible banner with `role="status"` and dismiss button.

---

## 4. Design Verification Route (`/design-check`)

- Route: `src/app/design-check/page.tsx`
- Interactive preview displaying:
  - Live font size toggling (20px, 22px, 24px) via `--sara-base-font-size`.
  - MicButton state cycling (`idle` $\rightarrow$ `listening` $\rightarrow$ `processing` $\rightarrow$ `speaking`).
  - Modal interaction, toast notifications, progress bar adjustments, and task row examples.

---

## 5. How to Test

### 5.1 Run All Unit Tests
```bash
npm test
```
**Test Results**: 7 test files, 68 passing unit tests (0 failures).

### 5.2 Build Verification
```bash
npm run build
```
Verify `/design-check` route builds cleanly alongside the main application.
