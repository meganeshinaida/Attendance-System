---
name: Horizon Academic System
colors:
  surface: '#faf9ff'
  surface-dim: '#ccdaff'
  surface-bright: '#faf9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f3ff'
  surface-container: '#e9edff'
  surface-container-high: '#e1e8ff'
  surface-container-highest: '#d9e2ff'
  on-surface: '#001a43'
  on-surface-variant: '#3e484f'
  inverse-surface: '#192f59'
  inverse-on-surface: '#edf0ff'
  outline: '#6e7880'
  outline-variant: '#bdc8d0'
  surface-tint: '#00658b'
  primary: '#00658b'
  on-primary: '#ffffff'
  primary-container: '#1ea7e0'
  on-primary-container: '#00384f'
  inverse-primary: '#7ed0ff'
  secondary: '#6f5d00'
  on-secondary: '#ffffff'
  secondary-container: '#ffdb2f'
  on-secondary-container: '#726000'
  tertiary: '#885200'
  on-tertiary: '#ffffff'
  tertiary-container: '#da8a1f'
  on-tertiary-container: '#4d2c00'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#c5e7ff'
  primary-fixed-dim: '#7ed0ff'
  on-primary-fixed: '#001e2d'
  on-primary-fixed-variant: '#004c6a'
  secondary-fixed: '#ffe165'
  secondary-fixed-dim: '#e7c50c'
  on-secondary-fixed: '#221b00'
  on-secondary-fixed-variant: '#544600'
  tertiary-fixed: '#ffdcbb'
  tertiary-fixed-dim: '#ffb869'
  on-tertiary-fixed: '#2c1700'
  on-tertiary-fixed-variant: '#683d00'
  background: '#faf9ff'
  on-background: '#001a43'
  surface-variant: '#d9e2ff'
  sky-blue: '#1EA7E0'
  academic-gold: '#F4D122'
  deep-navy: '#192F59'
  surface-white: '#FFFFFF'
  error-red: '#D32F2F'
typography:
  headline-xl:
    fontFamily: Manrope
    fontSize: 40px
    fontWeight: '800'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Manrope
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Manrope
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
  headline-md:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Manrope
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Manrope
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  container-margin-mobile: 16px
  container-margin-desktop: 40px
  gutter: 24px
  card-padding: 20px
---

## Brand & Style
The design system is engineered for a leading Cameroonian higher education institution, balancing modern academic rigor with a vibrant, accessible digital experience. The brand personality is **professional, trustworthy, and student-centric**, aiming to reduce the friction of administrative tasks like attendance tracking.

The visual style follows a **Corporate / Modern** aesthetic with **Minimalist** tendencies. It leverages high-quality white space to ensure clarity, while using vibrant accents to reflect the energy of a university campus. The interface utilizes a card-based architecture to provide a clear sense of information hierarchy and modularity, making the complex data of attendance and schedules easy to digest at a glance.

## Colors
The palette is rooted in a high-contrast pairing of **Sky Blue** and **Academic Gold**. 
- **Primary (Sky Blue):** Used for primary actions, active navigation states, and key brand identifiers. It evokes a sense of modern technology and clarity.
- **Secondary (Academic Gold):** Employed as a high-visibility accent for highlights, status indicators (like "Pending"), and call-outs.
- **Neutral (Deep Navy):** Utilized for typography and structural elements to provide a grounded, professional foundation that avoids the harshness of pure black.
- **Backgrounds:** Primarily white (#FFFFFF) to maintain a clean, "paper-like" feel conducive to an academic environment.

## Typography
The system uses **Manrope** across all levels to achieve a clean, technical, yet friendly sans-serif appearance. 
- **Headlines:** Use heavy weights (700-800) with slight negative letter spacing to create a commanding presence in dashboards.
- **Body Text:** Optimized for readability with a generous 1.5x line height. 
- **Labels:** Used for metadata, table headers, and captions, utilizing semi-bold weights to ensure they remain legible even at smaller sizes.
- **Academic Context:** When displaying student names or course titles, always use `headline-md` or `body-lg` to ensure high visibility.

## Layout & Spacing
This design system utilizes a **Fluid Grid** model based on an 8px spacing unit. 
- **Desktop:** 12-column grid with 24px gutters. Content is typically housed within central containers to prevent line lengths from becoming too wide.
- **Mobile:** 4-column grid with 16px side margins. Elements stack vertically, prioritizing the most recent attendance logs or upcoming classes.
- **Spacing Logic:** Vertical rhythm is maintained by using multiples of 8px. Use 24px-32px between sections and 8px-12px between related elements within a card.

## Elevation & Depth
Hierarchy is established through **Tonal Layers** and **Soft Shadows**. 
- **Level 0 (Background):** Pure white or very light gray (#F8FAFC).
- **Level 1 (Cards):** White surfaces with a very soft, diffused shadow (0px 4px 20px rgba(25, 47, 89, 0.05)). This creates a "floating" effect without feeling heavy.
- **Level 2 (Modals/Popovers):** Higher elevation with a more pronounced shadow and a subtle 1px border in a light neutral tone to define edges.
- **Interactions:** Buttons should use a slight lift on hover (increased shadow) to provide tactile feedback.

## Shapes
The shape language is defined by **Rounded** corners to evoke a modern and friendly atmosphere.
- **Standard Cards:** 1rem (16px) corner radius to create a soft, approachable frame for data.
- **Buttons & Inputs:** 0.5rem (8px) corner radius for a precise yet non-aggressive feel.
- **Avatar/Status Icons:** Full circles (pill-shaped) to distinguish them from structural UI components.

## Components
- **Buttons:** Primary buttons use a solid Sky Blue fill with white text. Secondary buttons use an Academic Gold fill for high-priority alerts or "Clock In" actions.
- **Attendance Cards:** These are the core units of the UI. They should feature a left-border accent (Primary Blue for "Present", Error Red for "Absent") and contain clear typography for Course Name, Time, and Lecturer.
- **Chips:** Used for status indicators (e.g., "Late", "Excused"). These should have a light tinted background of the status color with high-contrast text.
- **Input Fields:** Outlined style with a 1px Deep Navy border at 20% opacity. On focus, the border thickens and changes to Sky Blue.
- **Lists:** Attendance logs should be presented in clean lists with 16px of vertical padding between items and subtle horizontal dividers.
- **Imagery:** Use authentic photography of Cameroonian students and campus life. When photos are unavailable, use geometric patterns inspired by traditional Cameroonian textiles as subtle background watermarks.