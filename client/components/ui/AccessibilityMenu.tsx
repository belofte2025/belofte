"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Accessibility, X, RotateCcw, Check } from "lucide-react";

/**
 * Display preferences, set by the person using the app rather than by us.
 *
 * Everything here is written onto <html> — the text scale as an inline
 * font-size, the rest as data-a11y-* attributes that globals.css reads. Doing
 * it that way means the whole app responds, including screens nobody thought
 * about when this was written, and nothing has to be threaded through React.
 *
 * The same settings are applied again by a small script in the document head
 * so a reload does not flash the default styling first.
 */

const STORAGE_KEY = "petros.a11y";

const TEXT_SIZES = [
  { key: "sm",  label: "Small",  scale: "93.75%" },
  { key: "md",  label: "Normal", scale: "100%"   },
  { key: "lg",  label: "Large",  scale: "112.5%" },
  { key: "xl",  label: "Larger", scale: "125%"   },
] as const;

const BACKGROUNDS = [
  { key: "default",  label: "Default",   swatch: "#f4f7f6" },
  { key: "cream",    label: "Soft",      swatch: "#f7f3e8" },
  { key: "white",    label: "Plain",     swatch: "#ffffff" },
  { key: "contrast", label: "Contrast",  swatch: "#000000" },
] as const;

const ACCENTS = [
  { key: "default", label: "PETROS", swatch: "#087467" },
  { key: "eyo",     label: "EYO Blue", swatch: "#00aeef" },
] as const;

const BUTTON_STYLES = [
  { key: "default", label: "Default" },
  { key: "bold",    label: "Bold"    },
  { key: "outline", label: "Outline" },
] as const;

const SWITCHES = [
  { key: "links",   label: "Underline links",   hint: "Links are not told apart by colour alone" },
  { key: "motion",  label: "Reduce motion",     hint: "Stops fades, slides and hover growth" },
  { key: "targets", label: "Larger tap targets", hint: "Buttons and icons get more room" },
  { key: "focus",   label: "Strong focus ring", hint: "Shows clearly where the keyboard is" },
] as const;

type TextSize = (typeof TEXT_SIZES)[number]["key"];
type Background = (typeof BACKGROUNDS)[number]["key"];
type Accent = (typeof ACCENTS)[number]["key"];
type ButtonStyle = (typeof BUTTON_STYLES)[number]["key"];
type SwitchKey = (typeof SWITCHES)[number]["key"];

export type A11ySettings = {
  text: TextSize;
  background: Background;
  accent: Accent;
  buttons: ButtonStyle;
} & Record<SwitchKey, boolean>;

const DEFAULTS: A11ySettings = {
  text: "md",
  background: "default",
  accent: "default",
  buttons: "default",
  links: false,
  motion: false,
  targets: false,
  focus: false,
};

const isDefault = (s: A11ySettings) =>
  (Object.keys(DEFAULTS) as (keyof A11ySettings)[]).every((k) => s[k] === DEFAULTS[k]);

const applySettings = (s: A11ySettings) => {
  const root = document.documentElement;
  root.style.fontSize =
    TEXT_SIZES.find((t) => t.key === s.text)?.scale ?? "100%";
  root.dataset.a11yBackground = s.background;
  root.dataset.a11yAccent = s.accent;
  root.dataset.a11yButtons = s.buttons;
  for (const { key } of SWITCHES) {
    if (s[key]) root.dataset[`a11y${key[0].toUpperCase()}${key.slice(1)}`] = "on";
    else delete root.dataset[`a11y${key[0].toUpperCase()}${key.slice(1)}`];
  }
};

const readStored = (): A11ySettings => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<A11ySettings>) };
  } catch {
    // Private windows and blocked site data both throw here. The app is
    // perfectly usable at its defaults, so that is all this means.
    return DEFAULTS;
  }
};

export default function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<A11ySettings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // The head script has already applied whatever was stored; this only brings
  // React's copy into line so the panel shows the right selections.
  useEffect(() => {
    const stored = readStored();
    setSettings(stored);
    applySettings(stored);
    setReady(true);
  }, []);

  const update = useCallback((patch: Partial<A11ySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      applySettings(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* Settings still apply for this visit; they just will not be remembered. */
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    applySettings(DEFAULTS);
    setSettings(DEFAULTS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* nothing to clear */
    }
  }, []);

  // Escape closes, and a click anywhere else does too.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !panelRef.current?.contains(target) &&
        !buttonRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const changed = ready && !isDefault(settings);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Display and accessibility settings"
        title="Display settings"
        className="a11y-fab"
      >
        <Accessibility className="w-6 h-6" aria-hidden="true" />
        {changed && <span className="a11y-fab-dot" aria-hidden="true" />}
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-label="Display and accessibility settings"
          className="a11y-panel"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-gray-900">Display settings</h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
              aria-label="Close display settings"
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <fieldset className="mb-4">
            <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
              Text size
            </legend>
            <div className="grid grid-cols-4 gap-1.5">
              {TEXT_SIZES.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={settings.text === opt.key}
                  onClick={() => update({ text: opt.key })}
                  className={`min-h-10 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                    settings.text === opt.key
                      ? "border-blue-600 bg-blue-50 text-blue-800"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mb-4">
            <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
              Background
            </legend>
            <div className="grid grid-cols-4 gap-1.5">
              {BACKGROUNDS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={settings.background === opt.key}
                  onClick={() => update({ background: opt.key })}
                  className={`min-h-10 rounded-lg border px-1 text-[11px] font-semibold transition-colors flex flex-col items-center justify-center gap-1 ${
                    settings.background === opt.key
                      ? "border-blue-600 bg-blue-50 text-blue-800"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="block w-4 h-4 rounded-full border border-gray-300"
                    style={{ background: opt.swatch }}
                  />
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mb-4">
            <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
              Accent colour
            </legend>
            <div className="grid grid-cols-2 gap-1.5">
              {ACCENTS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={settings.accent === opt.key}
                  onClick={() => update({ accent: opt.key })}
                  className={`min-h-10 rounded-lg border px-2 text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
                    settings.accent === opt.key
                      ? "border-blue-600 bg-blue-50 text-blue-800"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="block w-4 h-4 rounded-full border border-black/10"
                    style={{ background: opt.swatch }}
                  />
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mb-4">
            <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
              Buttons
            </legend>
            <div className="grid grid-cols-3 gap-1.5">
              {BUTTON_STYLES.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={settings.buttons === opt.key}
                  onClick={() => update({ buttons: opt.key })}
                  className={`min-h-10 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                    settings.buttons === opt.key
                      ? "border-blue-600 bg-blue-50 text-blue-800"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mb-4">
            <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
              Also
            </legend>
            <div className="space-y-1">
              {SWITCHES.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  role="switch"
                  aria-checked={settings[opt.key]}
                  onClick={() => update({ [opt.key]: !settings[opt.key] } as Partial<A11ySettings>)}
                  className="w-full flex items-start gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-gray-50"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border ${
                      settings[opt.key]
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {settings[opt.key] && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-gray-900">{opt.label}</span>
                    <span className="block text-xs text-gray-500">{opt.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <button
            type="button"
            onClick={reset}
            disabled={!changed}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to default
          </button>

          <p className="mt-3 text-[11px] leading-snug text-gray-400">
            Saved on this device only. It changes nothing for anyone else using
            PETROS.
          </p>
        </div>
      )}
    </>
  );
}

/**
 * Applied in the document head, before anything is painted, so a reload does
 * not show the default styling for a moment first. Kept in sync with
 * applySettings above by hand — it has to run without React or any imports.
 */
export const A11Y_BOOT_SCRIPT = `
(function(){try{
  var raw = localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
  if(!raw) return;
  var s = JSON.parse(raw), r = document.documentElement;
  var sizes = {sm:"93.75%",md:"100%",lg:"112.5%",xl:"125%"};
  if(s.text && sizes[s.text]) r.style.fontSize = sizes[s.text];
  if(s.background) r.dataset.a11yBackground = s.background;
  if(s.accent) r.dataset.a11yAccent = s.accent;
  if(s.buttons) r.dataset.a11yButtons = s.buttons;
  ["links","motion","targets","focus"].forEach(function(k){
    if(s[k]) r.dataset["a11y"+k.charAt(0).toUpperCase()+k.slice(1)] = "on";
  });
}catch(e){}})();
`;
