import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as SelectPrimitive from "@radix-ui/react-select";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { motion, MotionConfig } from "motion/react";
import React, { createContext, useCallback, useContext, useMemo, useState, type PropsWithChildren } from "react";

export function PlasmerProvider({ children }: PropsWithChildren) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

type ButtonVariant = "primary" | "secondary" | "ghost";
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}
export function Button({ variant = "secondary", className = "", ...props }: ButtonProps) {
  const cls = ["p-btn", variant === "primary" ? "p-btn-primary" : variant === "ghost" ? "p-btn-ghost" : "", className]
    .filter(Boolean)
    .join(" ");
  return <button className={cls} {...props} />;
}

export function Card({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={["p-card", className].filter(Boolean).join(" ")} {...props} />;
}

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={["p-input", className].filter(Boolean).join(" ")} {...props} />;
}

export function Label({ className = "", ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={["p-label", className].filter(Boolean).join(" ")} {...props} />;
}

/* Dialog */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export function DialogContent({ title, description, children }: PropsWithChildren<{ title: string; description?: string }>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay style={{ position: "fixed", inset: 0, background: "rgba(28,25,23,0.35)" }} />
      <DialogPrimitive.Content asChild>
        <motion.div
          initial={{ opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          style={{ position: "fixed", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: "min(560px, calc(100vw - 2rem))", background: "var(--plasmer-surface)", border: "1px solid var(--plasmer-border)", borderRadius: 14, padding: "1.25rem", boxShadow: "var(--plasmer-shadow)", zIndex: 50 }}
        >
          <DialogPrimitive.Title className="plasmer-heading" style={{ margin: 0, fontSize: "1.2rem" }}>{title}</DialogPrimitive.Title>
          {description ? <DialogPrimitive.Description style={{ marginTop: "0.4rem", color: "var(--plasmer-muted)" }}>{description}</DialogPrimitive.Description> : null}
          <div style={{ marginTop: "1rem" }}>{children}</div>
        </motion.div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/* Drawer (right) */
export const Drawer = DialogPrimitive.Root;
export const DrawerTrigger = DialogPrimitive.Trigger;
export function DrawerContent({ title, description, children }: PropsWithChildren<{ title: string; description?: string }>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay style={{ position: "fixed", inset: 0, background: "rgba(28,25,23,0.28)" }} />
      <DialogPrimitive.Content asChild>
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: "min(420px, calc(100vw - 1rem))", background: "var(--plasmer-surface)", borderLeft: "1px solid var(--plasmer-border)", padding: "1rem", zIndex: 50, overflow: "auto" }}
        >
          <div className="p-row" style={{ marginBottom: "0.75rem" }}>
            <div>
              <DialogPrimitive.Title className="plasmer-heading" style={{ margin: 0, fontSize: "1.1rem" }}>{title}</DialogPrimitive.Title>
              {description ? <DialogPrimitive.Description style={{ margin: "0.25rem 0 0", color: "var(--plasmer-muted)", fontSize: "0.92rem" }}>{description}</DialogPrimitive.Description> : null}
            </div>
            <DialogPrimitive.Close asChild><Button variant="ghost" aria-label="Close">Close</Button></DialogPrimitive.Close>
          </div>
          {children}
        </motion.div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/* Switch */
export function Switch({ checked, onCheckedChange, label }: { checked: boolean; onCheckedChange: (v: boolean) => void; label: string }) {
  return (
    <label className="p-row" style={{ alignItems: "center" }}>
      <span>{label}</span>
      <SwitchPrimitive.Root checked={checked} onCheckedChange={onCheckedChange} style={{ width: 42, height: 26, background: checked ? "var(--plasmer-accent)" : "var(--plasmer-border)", borderRadius: 999, position: "relative", border: "1px solid var(--plasmer-border)", padding: 0 }}>
        <SwitchPrimitive.Thumb style={{ display: "block", width: 20, height: 20, background: "var(--plasmer-surface)", borderRadius: 999, transform: checked ? "translateX(18px)" : "translateX(2px)", transition: "transform 160ms ease-out" }} />
      </SwitchPrimitive.Root>
    </label>
  );
}

/* Tabs */
export const Tabs = TabsPrimitive.Root;
export const TabsList = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(function TabsList(props, ref) {
  return <TabsPrimitive.List ref={ref} {...props} style={{ display: "flex", gap: 8, flexWrap: "wrap", borderBottom: "1px solid var(--plasmer-border)", paddingBottom: 8, ...(props.style || {}) }} />;
});
export const TabsTrigger = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>>(function TabsTrigger(props, ref) {
  return <TabsPrimitive.Trigger ref={ref} {...props} className={["p-btn p-btn-ghost", props.className].filter(Boolean).join(" ")} />;
});
export const TabsContent = TabsPrimitive.Content;

/* Select */
export function Select({ value, onValueChange, options, ariaLabel }: { value: string; onValueChange: (v: string) => void; options: { value: string; label: string }[]; ariaLabel: string }) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger aria-label={ariaLabel} className="p-btn" style={{ minWidth: 180, justifyContent: "space-between", display: "inline-flex" }}>
        <SelectPrimitive.Value />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content position="popper" style={{ background: "var(--plasmer-surface)", border: "1px solid var(--plasmer-border)", borderRadius: 10, overflow: "hidden", zIndex: 60 }}>
          <SelectPrimitive.Viewport>
            {options.map((o) => (
              <SelectPrimitive.Item key={o.value} value={o.value} style={{ padding: "0.55rem 0.75rem", cursor: "pointer" }}>
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

export interface CommandItem {
  id: string;
  label: string;
  hint?: string;
}

/* Command Palette (commands + optional full-text document results) */
export function CommandPalette({ open, onOpenChange, items, onSelect, results = [], onResultSelect, onQueryChange }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  items: CommandItem[];
  onSelect: (id: string) => void;
  results?: CommandItem[];
  onResultSelect?: (id: string) => void;
  onQueryChange?: (q: string) => void;
}) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const needle = q.toLowerCase().trim();
    if (!needle) return items;
    return items.filter((i) => `${i.label} ${i.hint ?? ""}`.toLowerCase().includes(needle));
  }, [q, items]);
  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) { setQ(""); onQueryChange?.(""); } }}>
      <DialogContent title="Search" description="Find a workspace or a document.">
        <Input
          autoFocus
          placeholder="Type to search"
          value={q}
          onChange={(e) => { setQ(e.target.value); onQueryChange?.(e.target.value); }}
        />
        <div style={{ marginTop: 10, maxHeight: 320, overflow: "auto", display: "grid", gap: 6 }}>
          {filtered.map((i) => (
            <button key={i.id} className="p-btn p-btn-ghost" style={{ textAlign: "left", width: "100%" }} onClick={() => { onSelect(i.id); onOpenChange(false); setQ(""); onQueryChange?.(""); }}>
              <span style={{ fontWeight: 500 }}>{i.label}</span>
              {i.hint ? <span style={{ color: "var(--plasmer-muted)", marginLeft: 8, fontSize: 13 }}>{i.hint}</span> : null}
            </button>
          ))}
          {results.length > 0 ? (
            <div style={{ marginTop: 8, color: "var(--plasmer-muted)", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.04em" }}>Documents</div>
          ) : null}
          {results.map((r) => (
            <button key={r.id} className="p-btn p-btn-ghost" style={{ textAlign: "left", width: "100%" }} onClick={() => { onResultSelect?.(r.id); onOpenChange(false); setQ(""); onQueryChange?.(""); }}>
              <span style={{ fontWeight: 500 }}>{r.label}</span>
              {r.hint ? <span style={{ color: "var(--plasmer-muted)", marginLeft: 8, fontSize: 13 }}>{r.hint}</span> : null}
            </button>
          ))}
          {filtered.length === 0 && results.length === 0 ? <div className="plasmer-muted">No results.</div> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* Toast / Undo toast */
type ToastMsg = { id: string; title: string; actionLabel?: string; onAction?: () => void };
const ToastCtx = createContext<{ push: (msg: Omit<ToastMsg, "id">) => void } | null>(null);
export function ToastProvider({ children }: PropsWithChildren) {
  const [msgs, setMsgs] = useState<ToastMsg[]>([]);
  const push = useCallback((msg: Omit<ToastMsg, "id">) => {
    setMsgs((m) => [...m, { ...msg, id: crypto.randomUUID() }]);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      <ToastPrimitive.Provider swipeDirection="right">
        {children}
        {msgs.map((m) => (
          <ToastPrimitive.Root key={m.id} defaultOpen duration={5000} onOpenChange={(o) => { if (!o) setMsgs((all) => all.filter((x) => x.id !== m.id)); }}
            style={{ background: "var(--plasmer-surface)", border: "1px solid var(--plasmer-border)", borderRadius: 10, padding: "0.75rem 0.9rem", boxShadow: "var(--plasmer-shadow)", display: "flex", gap: 12, alignItems: "center" }}>
            <ToastPrimitive.Title style={{ fontWeight: 500 }}>{m.title}</ToastPrimitive.Title>
            {m.actionLabel && m.onAction ? <ToastPrimitive.Action altText={m.actionLabel} asChild><Button variant="ghost" onClick={m.onAction}>{m.actionLabel}</Button></ToastPrimitive.Action> : null}
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport style={{ position: "fixed", bottom: 16, right: 16, display: "grid", gap: 8, width: 360, maxWidth: "calc(100vw - 2rem)", zIndex: 100, listStyle: "none", padding: 0, margin: 0 }} />
      </ToastPrimitive.Provider>
    </ToastCtx.Provider>
  );
}
export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
