/* Trasti web UI kit — shared primitives. Exposed on window for sibling scripts. */
const { useState } = React;

/* Feather icon → inline SVG */
function Icon({ name, size = 20, stroke = 2, style }) {
  const ic = window.feather && feather.icons[name];
  const svg = ic ? ic.toSvg({ width: size, height: size, "stroke-width": stroke }) : "";
  return <span style={{ display: "inline-flex", ...style }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Logo({ height = 32, dark = false, wordmark = true }) {
  // Official artwork (gfx_pack): full lockup incl. "Simply Fair" tagline, or the square sygnet.
  const src = wordmark
    ? `../../assets/trasti-logo-lockup${dark ? "-white" : ""}.svg`
    : "../../assets/logo-mark.png";
  return <img src={src} alt="Trasti" style={{ height }} />;
}

function Btn({ children, variant = "primary", size = "md", icon, iconRight, onClick, style, type }) {
  const [h, setH] = useState(false);
  const sizes = { lg: { height: 48, pad: "0 32px", f: "var(--button-1)" },
    md: { height: 40, pad: "0 24px", f: "var(--button-2)" },
    sm: { height: 32, pad: "0 12px", f: "var(--button-3)" } }[size];
  const variants = {
    primary: { background: h ? "var(--primary-hover)" : "var(--primary)", color: "#fff", border: "1px solid transparent" },
    dark: { background: h ? "#0a2150" : "var(--neutral-900)", color: "#fff", border: "1px solid transparent" },
    secondary: { background: h ? "var(--surface)" : "#fff", color: "var(--neutral-700)", border: "1px solid var(--neutral-200)" },
    ghost: { background: h ? "var(--neutral-100)" : "transparent", color: "var(--neutral-700)", border: "1px solid transparent" },
  }[variant];
  return (
    <button type={type} onClick={onClick} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
        height: sizes.height, padding: sizes.pad, borderRadius: "var(--radius)", font: sizes.f,
        cursor: "pointer", whiteSpace: "nowrap", transition: "background .15s", ...variants, ...style }}>
      {icon && <Icon name={icon} size={size === "sm" ? 16 : 18} />}
      {children}
      {iconRight && <Icon name={iconRight} size={size === "sm" ? 16 : 18} />}
    </button>
  );
}

function Field({ label, value, onChange, placeholder, icon, error, hint, prefix }) {
  const [f, setF] = useState(false);
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
      {label && <span style={{ font: "var(--body-5)", fontWeight: 600, color: "var(--neutral-700)" }}>{label}</span>}
      <span style={{ display: "flex", alignItems: "center", gap: 10, height: 48, padding: "0 16px",
        borderRadius: "var(--radius)", background: "#fff",
        border: `1px solid ${error ? "var(--error)" : f ? "var(--blue-400)" : "var(--line-soft)"}`,
        outline: f ? "4px solid var(--primary)" : "none", outlineOffset: 2, transition: "outline .15s,border-color .15s" }}>
        {icon && <Icon name={icon} size={18} style={{ color: "var(--fg-muted)" }} />}
        {prefix && <span style={{ font: "var(--body-4)", color: "var(--fg-muted)" }}>{prefix}</span>}
        <input value={value} placeholder={placeholder} onFocus={() => setF(true)} onBlur={() => setF(false)}
          onChange={e => onChange && onChange(e.target.value)}
          style={{ border: 0, outline: "none", flex: 1, font: "var(--body-4)", color: "var(--neutral-800)", background: "transparent" }} />
      </span>
      {error && <span style={{ font: "var(--body-6)", color: "var(--error)" }}>{error}</span>}
      {hint && !error && <span style={{ font: "var(--body-6)", color: "var(--fg-muted)" }}>{hint}</span>}
    </label>
  );
}

function Check({ checked, onClick, children }) {
  const handleKeyDown = (e) => {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); onClick && onClick(); }
  };
  return (
    <span role="checkbox" aria-checked={!!checked} tabIndex={0}
      onClick={onClick} onKeyDown={handleKeyDown}
      style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", font: "var(--body-4)", color: "var(--neutral-700)" }}>
      <span style={{ width: 20, height: 20, borderRadius: 5, display: "grid", placeItems: "center", flex: "none",
        border: `1.5px solid ${checked ? "var(--primary)" : "var(--neutral-300)"}`, background: checked ? "var(--primary)" : "#fff", color: "#fff" }}>
        {checked && <Icon name="check" size={13} stroke={3} />}
      </span>
      {children}
    </span>
  );
}

function Toggle({ on, onClick }) {
  const handleKeyDown = (e) => {
    if (e.key === " ") { e.preventDefault(); onClick && onClick(); }
  };
  return (
    <span role="switch" aria-checked={!!on} tabIndex={0}
      onClick={onClick} onKeyDown={handleKeyDown}
      style={{ width: 40, height: 24, borderRadius: 999, flex: "none", cursor: "pointer",
        background: on ? "var(--primary)" : "var(--neutral-300)", position: "relative", transition: "background .15s" }}>
      <span style={{ position: "absolute", top: 2, left: on ? 18 : 2, width: 20, height: 20, borderRadius: "50%",
        background: "#fff", transition: "left .15s", boxShadow: "0 1px 2px rgba(0,0,0,.2)" }} />
    </span>
  );
}

function Badge({ tone = "success", icon, children }) {
  const t = { success: ["var(--success-bg)", "var(--success-strong)"], error: ["var(--error-bg)", "var(--error-strong)"],
    warning: ["var(--warning-bg)", "var(--warning-strong)"], info: ["var(--info-bg)", "var(--info-strong)"] }[tone];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 26, padding: "4px 10px",
      borderRadius: 999, background: t[0], color: t[1], font: "var(--caption-1)", lineHeight: 1.25, letterSpacing: ".03em" }}>
      {icon && <Icon name={icon} size={13} stroke={2.5} style={{ flex: "none" }} />}{children}
    </span>
  );
}

/* signature red-underline key word */
function Key({ children }) {
  return <span style={{ position: "relative", whiteSpace: "nowrap" }}>{children}
    <span style={{ position: "absolute", left: 0, right: 0, bottom: ".05em", height: ".13em",
      background: "var(--primary)", borderRadius: 2 }} /></span>;
}

Object.assign(window, { Icon, Logo, Btn, Field, Check, Toggle, Badge, Key });
