# Design System

## Direction

Dark, restrained product interface with two independent login compositions. Direction A is quiet and spacious. Direction B adds restrained kinetic cues while preserving the same component vocabulary.

## Color

- Canvas: near-black cool gray, `oklch(0.13 0.012 250)`
- Shell: cool charcoal, `oklch(0.18 0.014 250)`
- Glass: 8% to 14% white over the shell with 20px to 24px backdrop blur
- Ink: cool off-white, `oklch(0.94 0.01 240)`
- Muted ink: blue-gray, `oklch(0.72 0.025 245)`
- Accent: desaturated mist blue, `oklch(0.69 0.055 235)`
- Secondary glow: gray violet or cyan-gray below 14% opacity
- Paper: muted blue-gray white, `oklch(0.84 0.018 235)`

## Typography

Use the system sans stack with Microsoft YaHei and PingFang SC first. Form labels and buttons use 14px to 15px. Page titles use 38px to 56px on desktop and 32px to 40px on small screens.

## Radius and Spacing

- Outer shell: 28px
- Login card: 22px
- Paper project card: 18px
- Controls: 14px
- Major spacing: 24px to 32px
- Control spacing: 12px to 16px

## Components

- Glass login card: 12% white, 22px blur, low-contrast 1px edge, compact 8px shadow only where needed
- Inputs: dark translucent fill, persistent label, 48px minimum height, mist-blue focus ring
- Primary button: subtle vertical lightness gradient, 1px highlight, 2px hover lift
- Secondary providers: neutral translucent controls with equal hierarchy
- Project card: cool paper surface, faint fiber lines below 5% opacity, 2px edge depth, no distressing

## Motion

Use 180ms to 240ms ease-out transitions for hover and focus. Direction B may use a slow status pulse and a restrained edge scan. Disable all nonessential motion under `prefers-reduced-motion: reduce`.

## Responsive Behavior

Desktop uses a 45/55 split inside a 16:9-oriented shell. Below 900px, stack brand content above the login card. Below 560px, remove nonessential project details and reduce outer padding while preserving 44px touch targets.
