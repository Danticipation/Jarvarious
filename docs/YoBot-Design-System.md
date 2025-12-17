🧠 YoBot Design System

This is the official visual and UI style guide for all future YoBot® Command Center components, layouts, and features. Every file and function must follow this exactly to prevent duplicate styling, confusion, or wasted rebuilds.  This is a fully automated system and building to scale.  If you feel that it needs something, add it.  We don't want to skip anything or cut corners.

---

## ✅ Global Styling Reference

| Component              | Styling Details                                                                 | Matches YoBot® Branding? |
|------------------------|----------------------------------------------------------------------------------|---------------------------|
| **Background**         | `bg-[#000000]` (pure black)                                                     | ✅ Yes                    |
| **Card Containers**    | `bg-[#1a1a1a]`, `border-4 border-[#0d82da]`, `shadow-2xl`                        | ✅ Charcoal + blue glow   |
| **Card Shadows**       | `box-shadow: 0 0 25px #0d82da`                                                   | ✅ Electric glow          |
| **Font Colors**        | `text-white`, `text-[#c3c3c3]`                                                  | ✅ Correct contrast       |
| **Primary Buttons**    | `.btn-blue`, `.btn-green`, `.btn-red`, `.btn-silver`, etc.                       | ✅ Fully supported        |
| **Analytics Cards**    | Dark bg, thin blue border, inner glow                                           | ✅ Consistent             |
| **Emoji Buttons**      | Every button includes an emoji                                                  | ✅ Great UX               |
| **Zendesk Widget**     | Renders inside same styled container                                             | ✅ Clean integration      |

---

## ✅ Global Rules for All Components

### 🌑 Background
- Full app background = `#000000`

### 🧱 Cards
- **Outer card:** Charcoal `#1a1a1a`
- **Border:** Electric-blue glow → `box-shadow: 0 0 25px #0d82da`
- **Inner items:** Black `#000000`, thin border + subtle glow

### 🎨 Fonts
- White `#FFFFFF` by default
- Secondary text: `#c3c3c3`

### 🔘 Buttons
- Rounded, large padding, glow on hover
- Color themes:
  - Blue → Primary
  - Green → Success
  - Red → Danger
  - Silver → Neutral
  - Purple → Creative
- All buttons **must** include relevant emojis

---

## 🖥️ Command Center Layout (Example)

### 🔲 Main Container
- `bg-black`, `text-white`, `p-10`
- `space-y-12` between stacked sections

---

### 🚀 Interactive Tools Section

**Container Styling:**
- `bg-[#1a1a1a]`, `border-4 border-[#0d82da]`, glowing `box-shadow`
- Title: `🚀 Quick Action Launchpad`

**Buttons Grid:**

| Emoji | Label             | Color    |
|-------|-------------------|----------|
| 📞    | Start Pipeline     | Green    |
| 💬    | Manual Call        | Green    |
| 🔍    | Lead Scraper       | Green    |
| ✍️    | Content Creator    | Purple   |
| 📩    | MailChimp          | Purple   |
| 🗂     | HubSpot CRM        | Purple   |
| 📊    | Generate Report    | Orange   |
| 📤    | Quick Export       | Orange   |
| 🚨    | Emergency          | Red      |

All buttons have 3D glow, hover glow, rounded corners.

---

### 📊 Analytics Dashboard Section

**Styling:**
- Same charcoal + electric blue card
- Title: `📊 Analytics Dashboard`

**Mini Cards:**
- `bg-[#000000]`, thin `border-[#0d82da]`, `box-shadow: 0 0 12px #0d82da`
- Emoji title in bold, large white numbers

---

## ✅ Developer Reminder

Every page, tool, modal, and component **must match this system**.  
Do **not** create new color schemes, duplicate button styles, or containers that don’t follow this.

**→ Paste this link into every new agent prompt:**  
👉 [https://github.com/tyson-yobot/command-center/wiki/YoBot-Design-System](https://github.com/tyson-yobot/command-center/wiki/YoBot-Design-System)

---

> Last updated: {{Today’s Date}}