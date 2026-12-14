/* ==========================================================================
   BUSYBEEZ — SITE CONFIG
   Edit this one file to update contact details and form delivery everywhere.
   Any element with data-bind="phone|email|hours|..." is filled from here.
   ========================================================================== */
window.BUSYBEEZ = {
  company: "Busybeez Ltd",

  // The only public contact channel. Every enquiry is delivered here.
  email: "info@busybeez.services",

  // Verified from the current website
  hours: "Mon – Sat, 09:00 – 17:00",
  hoursNote: "Late nights, weekends & bank holidays by arrangement",
  area: "London & Greater London",

  /* ----------------------------------------------------------------------
     QUOTE FORM DELIVERY
     Default: FormSubmit (formsubmit.co) — free, no account needed, sends every
     enquiry straight to `email` above.
     ⚠ ONE-TIME STEP: the very first enquiry triggers an activation email to
     info@busybeez.services. Click "Activate form" in it, and from then on every
     enquiry arrives in that inbox. (Send yourself a test enquiry after going live.)
     Alternatives: set provider to "web3forms" or "formspree" and add the key.
     ---------------------------------------------------------------------- */
  form: {
    provider: "formsubmit",    // "formsubmit" | "web3forms" | "formspree"
    web3formsKey: "",
    formspreeEndpoint: ""
  },

  /* Postcode areas treated as "core coverage" by the Areas checker.
     These are the postcode areas that make up London / Greater London.
     ⚠ Confirm with Busybeez and trim or extend as needed. */
  coverage: {
    central: ["EC", "WC"],
    inner: ["E", "N", "NW", "SE", "SW", "W"],
    outer: ["BR", "CR", "DA", "EN", "HA", "IG", "KT", "RM", "SM", "TW", "UB", "WD"]
  }
};
