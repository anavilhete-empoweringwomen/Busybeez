# Busybeez Ltd — website

A static, multi-page site you can host anywhere: GitHub Pages, Netlify, Cloudflare Pages or any ordinary web host. It needs no build step and no dependencies, and the fonts are self-hosted.

```
index.html        Home
services.html     Services (filters + expandable rows, deep links like services.html#office-cleaning)
about.html        About us
areas.html        Areas we cover (with a postcode checker)
contact.html      Request a quote (working form)
privacy.html      Privacy policy (placeholder, to be replaced)
404.html          Not-found page
assets/js/config.js   ← edit contact details, form delivery and coverage here
assets/js/main.js     motion and interactions (vanilla JS)
assets/css/styles.css design system
sitemap.xml, robots.txt
```

## Before launch: what needs real information

1. **Contact = email only.** The site has no phone number. Every contact point and the quote form go to **info@busybeez.services**. To change the address, edit `email` in `assets/js/config.js` and the `mailto:` links in the HTML.
2. **Activate the form (one-time step).** The form sends through FormSubmit (formsubmit.co). It's free and needs no account. The first enquiry after launch sends an activation email to info@busybeez.services: click **Activate Form** in it. After that, every enquiry arrives in that inbox as a neat table, and replying goes straight to the customer. Send a test enquiry yourself as soon as the site is live. If you'd rather use Web3Forms or Formspree, switch `form.provider` in `config.js`.
3. **Logo.** The original logo file couldn't be downloaded, so the site uses a new hexagon "bee-stripe" mark (inline SVG, plus `assets/img/logo.svg` and `favicon.svg`). Swap it in if Busybeez wants to keep the old logo.
4. **Photography.** The images are free-licence Unsplash photos linked by URL. For the best result and the fastest load, replace them with Busybeez's own photos saved in `assets/img/`. If an image fails to load, its frame shows a branded gradient instead of a broken icon.
5. **Services.** Services marked "proposed" came from the brief rather than the current site. Confirm them before launch: Commercial premises, Retail, Common areas, Commercial deep clean, Commercial end-of-tenancy, and all five residential services. They're defined in the build data (each row has a `data-src` attribute in `services.html`).
6. **About → "Our story"** and **privacy.html** contain clearly marked placeholders.
7. **Coverage.** The checker treats London's postcode areas (EC, WC, E, N, NW, SE, SW, W, BR, CR, DA, EN, HA, IG, KT, RM, SM, TW, UB, WD) as core coverage. Edit the lists in `config.js`.

## Claims deliberately left out
The current site claims "kills 99.999% of bacteria / BS EN 1276", a "100% satisfaction guarantee", and Level 4 / CSCT / AHE / CMI certifications. Several of these look like leftover GoDaddy template text, so none of them appear on the new site. Add any that Busybeez can verify. The site includes no testimonials. There's a ready-made template in a comment in `index.html` for when real reviews exist.

## Motion and accessibility
- Palette: Emerald #0F5C45 and White #FFFFFF as the main colours, with Tangerine #F28C28 for details (dots, arrows, ticks, active states). Glossy finish: gradient buttons with a glass highlight, frosted header and chips, soft-lit cards. All colours are defined in the v3 block at the end of styles.css.
- Living background (v4): soft emerald and tangerine light drifts slowly and follows the pointer and scroll, a faint dot grid pans, and glossy soap bubbles rise through the page. Bubble count drops on phones, and everything stops for visitors who prefer reduced motion.
- Photos: if any image fails to load, the site automatically tries a backup photo (list in main.js → POOL), so no frame is ever left empty.
- On first visit in a session, a short animated loader plays (about 1.5 s). After that, pages change with a curtain transition.
- Images reveal with a squeegee-style wipe and a highlight sheen as they scroll into view. Other effects: masked word reveals, scroll-linked text highlight, layered parallax, pinned horizontal services, magnetic buttons.
- Parallax and the pinned scroll switch off below 900 px.
- `prefers-reduced-motion` turns off every animation.
- The site uses semantic landmarks, includes a skip link, supports keyboard focus, and labels all form fields. The form announces errors.
