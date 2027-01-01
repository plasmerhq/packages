import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { AppIcon } from "../icons/AppIcon.js";
import { Button, Card, Input, Label, Select, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "../primitives/index.js";
import { applyTheme, getStoredTheme, setStoredTheme, type ThemeMode } from "../tokens.js";

export interface AccountSettingsProps {
  onExportAll?: () => Promise<void> | void;
  onGenerateRecoveryKit?: () => Promise<void> | void;
}

const THEME_OPTIONS: { value: ThemeMode; label: string; swatch: string; text: string }[] = [
  { value: "light", label: "Light", swatch: "#FAF9F6", text: "#1C1917" },
  { value: "dark", label: "Dark", swatch: "#121114", text: "#FAF9F6" },
  { value: "system", label: "System", swatch: "linear-gradient(135deg,#FAF9F6 50%,#121114 50%)", text: "#1C1917" },
  { value: "high-contrast", label: "High Contrast", swatch: "#000000", text: "#FFE600" },
];

export function AccountSettings({ onExportAll, onGenerateRecoveryKit }: AccountSettingsProps) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [botProtection, setBotProtection] = useState("standard");
  const [blockTrackers, setBlockTrackers] = useState(true);
  const [offlineSearch, setOfflineSearch] = useState(true);
  const [printWhite, setPrintWhite] = useState(true);
  const [retention, setRetention] = useState("10y");
  const [density, setDensity] = useState("comfortable");
  const [syncContacts, setSyncContacts] = useState(false);

  useEffect(() => {
    const stored = getStoredTheme();
    setTheme(stored);
    applyTheme(stored);
  }, []);

  function chooseTheme(mode: ThemeMode) {
    setTheme(mode);
    setStoredTheme(mode);
    applyTheme(mode);
  }

  return (
    <div className="plasmer-ui" style={{ maxWidth: 1100, margin: "0 auto", padding: "1.5rem" }}>
      <header style={{ marginBottom: "1.25rem" }}>
        <p style={{ margin: 0, color: "var(--plasmer-muted)", fontSize: 13, fontWeight: 500, letterSpacing: "0.02em", textTransform: "uppercase" }}>Account</p>
        <h1 className="plasmer-heading" style={{ margin: "0.25rem 0 0", fontSize: "2rem" }}>Settings</h1>
        <p style={{ margin: "0.5rem 0 0", color: "var(--plasmer-muted)", maxWidth: 680 }}>
          Manage your profile, appearance, privacy, security, and how Plasmer works across your devices.
        </p>
      </header>

      <Tabs defaultValue="profile">
        <TabsList aria-label="Account settings sections">
          <TabsTrigger value="profile">Profile & Storage</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="privacy">Privacy & Bot Protection</TabsTrigger>
          <TabsTrigger value="security">Security & Plasmer Guard</TabsTrigger>
          <TabsTrigger value="recovery">Recovery & Legacy</TabsTrigger>
          <TabsTrigger value="plaza">Plaza AI, Mail Connector & MCP</TabsTrigger>
          <TabsTrigger value="move">Plasmer Move & Household</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" style={{ marginTop: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 16 }}>
            <Card style={{ padding: 20 }}>
              <h2 className="plasmer-heading" style={{ marginTop: 0, fontSize: "1.15rem" }}>Storage</h2>
              <p className="plasmer-muted" style={{ marginTop: 4 }}>How your space is used across Plasmer.</p>
              <div style={{ marginTop: 14 }}>
                <div style={{ display: "flex", height: 14, borderRadius: 999, overflow: "hidden", border: "1px solid var(--plasmer-border)" }} aria-label="Storage usage bar">
                  <div style={{ width: "35%", background: "#7E22CE" }} title="Mail" />
                  <div style={{ width: "25%", background: "#0F766E" }} title="Files" />
                  <div style={{ width: "20%", background: "#C08457" }} title="Photos" />
                  <div style={{ width: "8%", background: "#78716C" }} title="Notes" />
                  <div style={{ flex: 1, background: "var(--plasmer-surface-2)" }} title="Free" />
                </div>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 10, fontSize: 13, color: "var(--plasmer-muted)" }}>
                  <span><span style={{ color: "#7E22CE" }}>●</span> Mail</span>
                  <span><span style={{ color: "#0F766E" }}>●</span> Files</span>
                  <span><span style={{ color: "#C08457" }}>●</span> Photos</span>
                  <span><span style={{ color: "#78716C" }}>●</span> Notes</span>
                </div>
              </div>
              <div style={{ marginTop: 20 }} className="p-stack">
                <div className="p-row">
                  <div>
                    <div style={{ fontWeight: 500 }}>File version retention</div>
                    <div className="plasmer-muted" style={{ fontSize: 13 }}>How long Plasmer Files keeps older versions.</div>
                  </div>
                  <Select ariaLabel="File version retention" value={retention} onValueChange={setRetention} options={[{ value: "10y", label: "10 years" }, { value: "1y", label: "1 year" }, { value: "90d", label: "90 days" }]} />
                </div>
                <Switch checked={offlineSearch} onCheckedChange={setOfflineSearch} label="Offline search" />
              </div>
            </Card>

            <Card style={{ padding: 20 }}>
              <h2 className="plasmer-heading" style={{ marginTop: 0, fontSize: "1.15rem" }}>Your data</h2>
              <p className="plasmer-muted" style={{ marginTop: 4 }}>Take a copy of everything in your account.</p>
              <div style={{ marginTop: 16 }}>
                <Button variant="primary" onClick={() => void onExportAll?.()}>
                  Export all data
                </Button>
                <p className="plasmer-muted" style={{ fontSize: 13, marginTop: 10 }}>
                  Includes mail, files, notes, and account records in a portable format.
                </p>
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="appearance" style={{ marginTop: 16 }}>
          <Card style={{ padding: 20 }}>
            <h2 className="plasmer-heading" style={{ marginTop: 0, fontSize: "1.15rem" }}>Theme</h2>
            <p className="plasmer-muted" style={{ marginTop: 4 }}>Choose how Plasmer looks on this device. This setting lives here, not in the top bar.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 12, marginTop: 16 }}>
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => chooseTheme(opt.value)}
                    aria-pressed={active}
                    aria-label={`${opt.label} theme`}
                    className="p-card"
                    style={{ padding: 10, textAlign: "left", borderColor: active ? "var(--plasmer-accent)" : "var(--plasmer-border)", borderWidth: active ? 2 : 1, background: "var(--plasmer-surface)" }}
                  >
                    <div style={{ height: 72, borderRadius: 8, border: "1px solid var(--plasmer-border)", background: opt.swatch, display: "flex", alignItems: "end", padding: 8 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: opt.value === "high-contrast" ? "#FFE600" : opt.value === "dark" ? "#FAF9F6" : "#1C1917" }}>Aa</span>
                    </div>
                    <div style={{ marginTop: 8, fontWeight: 500, display: "flex", alignItems: "center", gap: 8 }}>
                      {active ? <motion.span layoutId="theme-active" style={{ width: 8, height: 8, borderRadius: 999, background: "var(--plasmer-accent)", display: "inline-block" }} /> : <span style={{ width: 8, height: 8 }} />}
                      {opt.label}
                    </div>
                  </button>
                );
              })}
            </div>

            <div style={{ marginTop: 22, display: "grid", gap: 14, maxWidth: 620 }}>
              <Switch checked={printWhite} onCheckedChange={setPrintWhite} label="Always print Docs and Sheets on pure white paper" />
              <div className="p-row">
                <div>
                  <div style={{ fontWeight: 500 }}>Mobile swipe gesture</div>
                  <div className="plasmer-muted" style={{ fontSize: 13 }}>Default action when you swipe a message or item.</div>
                </div>
                <Select ariaLabel="Mobile swipe gesture default" value="archive" onValueChange={() => {}} options={[{ value: "archive", label: "Archive" }, { value: "delete", label: "Delete" }, { value: "snooze", label: "Snooze" }]} />
              </div>
              <div className="p-row">
                <div>
                  <div style={{ fontWeight: 500 }}>Density</div>
                  <div className="plasmer-muted" style={{ fontSize: 13 }}>Adjust spacing for lists and tables.</div>
                </div>
                <Select ariaLabel="Density" value={density} onValueChange={setDensity} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="privacy" style={{ marginTop: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <Card style={{ padding: 20 }}>
              <h2 className="plasmer-heading" style={{ marginTop: 0, fontSize: "1.15rem" }}>Bot protection</h2>
              <p className="plasmer-muted" style={{ marginTop: 4 }}>Optional challenge for sign-in and sensitive actions. Turn it off if you use VPN or Tor and prefer fewer interruptions.</p>
              <div style={{ marginTop: 14, maxWidth: 320 }}>
                <Label htmlFor="bot-mode">Protection level</Label>
                <Select ariaLabel="Bot protection level" value={botProtection} onValueChange={setBotProtection} options={[{ value: "standard", label: "Standard" }, { value: "strict", label: "Strict" }, { value: "off", label: "Off (VPN/Tor friendly)" }]} />
              </div>
              <div style={{ marginTop: 18 }}>
                <Switch checked={blockTrackers} onCheckedChange={setBlockTrackers} label="Block email trackers" />
              </div>
            </Card>
            <Card style={{ padding: 20 }}>
              <h2 className="plasmer-heading" style={{ marginTop: 0, fontSize: "1.15rem" }}>Permissions & sync</h2>
              <div className="p-stack" style={{ marginTop: 10 }}>
                <Switch checked={syncContacts} onCheckedChange={setSyncContacts} label="Phone contacts and calendar sync (opt-in)" />
                <p className="plasmer-muted" style={{ fontSize: 13, margin: 0 }}>
                  When enabled, Plasmer syncs contacts and calendar data you choose. You can review and remove access in the permission grants ledger.
                </p>
                <div style={{ marginTop: 8, padding: 12, border: "1px solid var(--plasmer-border)", borderRadius: 10, background: "var(--plasmer-surface-2)" }}>
                  <div style={{ fontWeight: 500, marginBottom: 6 }}>Permission grants ledger</div>
                  <div className="plasmer-muted" style={{ fontSize: 13 }}>No grants yet. When an app action needs access, Plasmer asks with Allow Once, Always Allow, or Deny.</div>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="security" style={{ marginTop: 16 }}>
          <Card style={{ padding: 20 }}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <AppIcon name="shield" size={28} title="Plasmer Guard" />
              <div>
                <h2 className="plasmer-heading" style={{ margin: 0, fontSize: "1.15rem" }}>Security & Plasmer Guard</h2>
                <p className="plasmer-muted" style={{ marginTop: 6, maxWidth: 700 }}>Manage sign-in, passkeys, and the extra checks Plasmer uses to protect your account. Strict FIDO2 mode can be enabled for high-security setups.</p>
              </div>
            </div>
            <div style={{ marginTop: 16, display: "grid", gap: 12, maxWidth: 620 }}>
              <Switch checked={false} onCheckedChange={() => {}} label="Require passkey (FIDO2) for sign-in (Plasmer Guard strict mode)" />
              <div className="p-row">
                <div>
                  <div style={{ fontWeight: 500 }}>Active sessions</div>
                  <div className="plasmer-muted" style={{ fontSize: 13 }}>Sign out other devices if something looks unfamiliar.</div>
                </div>
                <Button variant="secondary">Review sessions</Button>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="recovery" style={{ marginTop: 16 }}>
          <Card style={{ padding: 20 }}>
            <h2 className="plasmer-heading" style={{ marginTop: 0, fontSize: "1.15rem" }}>Recovery & Legacy</h2>
            <p className="plasmer-muted" style={{ marginTop: 4 }}>Keep a recovery kit in a safe place. It helps you regain access if you lose your password or device.</p>
            <div style={{ display: "flex", gap: 12, marginTop: 14, flexWrap: "wrap" }}>
              <Button variant="primary" onClick={() => void onGenerateRecoveryKit?.()}>Generate recovery kit (PDF)</Button>
              <Button variant="secondary">Copy recovery phrase</Button>
            </div>
            <div style={{ marginTop: 20, maxWidth: 680 }}>
              <Label htmlFor="legacy-contact">Legacy contact email</Label>
              <Input id="legacy-contact" type="email" placeholder="name@example.com" />
              <p className="plasmer-muted" style={{ fontSize: 13, marginTop: 8 }}>A legacy contact can request access after a waiting period you choose. You will be notified and can stop the request.</p>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="plaza" style={{ marginTop: 16 }}>
          <Card style={{ padding: 20 }}>
            <h2 className="plasmer-heading" style={{ marginTop: 0, fontSize: "1.15rem" }}>Plaza AI, Local Mail Connector & MCP</h2>
            <p className="plasmer-muted" style={{ marginTop: 4 }}>Control how Plaza Draft helps you and which local tools can connect.</p>
            <div className="p-stack" style={{ marginTop: 14, maxWidth: 700 }}>
              <Switch checked={true} onCheckedChange={() => {}} label="Plaza Draft suggestions (drafts only; never sends mail)" />
              <Switch checked={false} onCheckedChange={() => {}} label="Local Mail Connector" />
              <div style={{ padding: 12, border: "1px solid var(--plasmer-border)", borderRadius: 10, background: "var(--plasmer-surface-2)" }}>
                <div style={{ fontWeight: 500 }}>MCP connections</div>
                <p className="plasmer-muted" style={{ fontSize: 13, margin: "6px 0 0" }}>Local MCP tools run on this device and ask before taking actions. No mail send tool is exposed.</p>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="move" style={{ marginTop: 16 }}>
          <Card style={{ padding: 20 }}>
            <h2 className="plasmer-heading" style={{ marginTop: 0, fontSize: "1.15rem" }}>Plasmer Move & Household</h2>
            <p className="plasmer-muted" style={{ marginTop: 4 }}>Move your data in or out, and manage household members and plan.</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 14 }}>
              <div style={{ padding: 14, border: "1px solid var(--plasmer-border)", borderRadius: 10 }}>
                <div style={{ fontWeight: 500 }}>Plasmer Move</div>
                <p className="plasmer-muted" style={{ fontSize: 13 }}>Import from another provider or export a portable copy.</p>
                <Button variant="secondary">Open Plasmer Move</Button>
              </div>
              <div style={{ padding: 14, border: "1px solid var(--plasmer-border)", borderRadius: 10 }}>
                <div style={{ fontWeight: 500 }}>Household</div>
                <p className="plasmer-muted" style={{ fontSize: 13 }}>Share plan benefits with people you trust.</p>
                <Button variant="secondary">Manage household</Button>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
