import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  UserRound,
  Users,
  FolderOpen,
  Bell,
  ShieldCheck,
  Moon,
  ChevronRight,
  Languages,
  MapPin,
  LogOut,
  Trash2,
  KeyRound,
  Mic,
  Camera,
  Loader2,
  Plus,
  X,
  Mail,
  Phone,
  Calendar,
  Pencil,
} from "lucide-react";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useCallback, useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useI18n, LANGUAGES, type Lang } from "@/lib/i18n";
import {
  getAuthSessionContext,
  getCurrentUser,
  getUserProfile,
  signOutUser,
  updateUserProfile,
  type ActiveUser,
  type UserProfileRecord,
} from "@/lib/auth-helper";
import {
  requestCamera,
  requestLocation,
  requestMicrophone,
  requestNotifications,
} from "@/lib/permissions";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — Meyyurai" }] }),
  component: ProfileScreen,
});

type Contact = { id: string; name: string; phone: string; relationship: string | null };

function formatCreatedAt(iso?: string | null): string {
  if (!iso) return "Member";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

function ProfileScreen() {
  const { t, setLang, lang } = useI18n();
  const navigate = useNavigate();
  const [dark, setDark] = useState(false);
  const [activeUser, setActiveUserState] = useState<ActiveUser | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [editForm, setEditForm] = useState({ full_name: "", phone_number: "" });
  const [newContact, setNewContact] = useState({ name: "", phone: "", relationship: "" });
  const [newPw, setNewPw] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [dark]);

  const loadAccountAndContacts = useCallback(async () => {
    const currentUser = await getCurrentUser();
    setActiveUserState(currentUser);

    if (!currentUser) {
      return;
    }

    const loadedProfile = await getUserProfile(currentUser);
    if (loadedProfile) {
      setProfile(loadedProfile);
      setEditForm({
        full_name: loadedProfile.full_name || "",
        phone_number: loadedProfile.phone_number || "",
      });
    }

    const auth = await getAuthSessionContext();
    if (auth) {
      try {
        const res = await fetch("/api/contacts", { headers: auth.headers });
        if (res.ok) {
          const data = await res.json();
          const apiList: Contact[] = data.emergency_contacts || [];
          if (apiList.length > 0) {
            setContacts(apiList);
            return;
          }
        }
      } catch {
        // Fallback to direct Supabase query below
      }
    }

    const { data: cs } = await supabase
      .from("emergency_contacts")
      .select("id, name, phone, relationship")
      .eq("user_id", currentUser.id)
      .order("created_at");
    if (cs) {
      setContacts(cs as Contact[]);
    }
  }, []);

  useEffect(() => {
    void loadAccountAndContacts();
  }, [loadAccountAndContacts]);

  const onLangChange = async (v: Lang) => {
    setLang(v);
    if (activeUser?.id) {
      await supabase
        .from("profiles")
        .update({ preferred_language: v, language: v })
        .eq("id", activeUser.id);
    }
  };

  const onSaveProfile = async () => {
    if (!activeUser?.id) return;
    if (editForm.full_name.trim().length < 2) {
      toast.error("Full name must be at least 2 characters.");
      return;
    }
    const phoneTrim = editForm.phone_number.trim();
    if (phoneTrim) {
      const digits = phoneTrim.replace(/[^0-9]/g, "");
      if (digits.length < 10 || digits.length > 15) {
        toast.error("Please enter a valid 10–15 digit phone number.");
        return;
      }
    }

    setBusy(true);
    try {
      const res = await updateUserProfile(activeUser.id, {
        full_name: editForm.full_name.trim(),
        phone_number: phoneTrim || null,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.profile) {
        setProfile(res.profile);
      }
      setEditOpen(false);
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setBusy(false);
    }
  };

  const onSignOut = async () => {
    await signOutUser();
    toast.success("Signed out securely.");
    navigate({ to: "/login", replace: true });
  };

  const onAddContact = async () => {
    if (!newContact.name.trim() || !newContact.phone.trim()) {
      toast.error("Name and phone number are required");
      return;
    }
    setBusy(true);
    try {
      const auth = await getAuthSessionContext();
      if (auth) {
        const res = await fetch("/api/contacts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...auth.headers,
          },
          body: JSON.stringify({
            name: newContact.name.trim(),
            phone: newContact.phone.trim(),
            relationship: newContact.relationship.trim() || "Trusted Contact",
          }),
        });
        if (res.ok) {
          await loadAccountAndContacts();
          setNewContact({ name: "", phone: "", relationship: "" });
          setAddOpen(false);
          toast.success("Emergency contact saved!");
          return;
        }
      }

      if (activeUser?.id) {
        const { data, error } = await supabase
          .from("emergency_contacts")
          .insert({
            user_id: activeUser.id,
            name: newContact.name.trim(),
            phone: newContact.phone.trim(),
            relationship: newContact.relationship.trim() || null,
          })
          .select("id, name, phone, relationship")
          .single();

        if (error) {
          toast.error(error.message);
          return;
        }
        setContacts((prev) => [...prev, data as Contact]);
        toast.success("Emergency contact saved!");
      }

      setNewContact({ name: "", phone: "", relationship: "" });
      setAddOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add contact");
    } finally {
      setBusy(false);
    }
  };

  const onRemoveContact = async (id: string) => {
    try {
      const auth = await getAuthSessionContext();
      if (auth) {
        const res = await fetch(`/api/contacts/${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: auth.headers,
        });
        if (res.ok) {
          setContacts((prev) => prev.filter((c) => c.id !== id));
          toast.success("Contact removed");
          return;
        }
      }
      const { error } = await supabase.from("emergency_contacts").delete().eq("id", id);
      if (error) {
        toast.error(error.message);
        return;
      }
      setContacts((prev) => prev.filter((c) => c.id !== id));
      toast.success("Contact removed");
    } catch {
      toast.error("Unable to delete contact");
    }
  };

  const onChangePassword = async () => {
    if (newPw.length < 8) {
      toast.error("Password must be at least 8 characters long.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setNewPw("");
    setPwOpen(false);
    toast.success("Password updated");
  };

  const onDeleteAccount = async () => {
    setBusy(true);
    const auth = await getAuthSessionContext();
    if (auth) {
      await fetch("/api/users/me", {
        method: "DELETE",
        headers: auth.headers,
      }).catch(() => {});
    }
    if (activeUser?.id) {
      await supabase.from("profiles").delete().eq("id", activeUser.id);
    }
    await signOutUser();
    setBusy(false);
    toast.success("Account data removed. Goodbye.");
    navigate({ to: "/login", replace: true });
  };

  const displayName =
    profile?.full_name ||
    activeUser?.user_metadata?.full_name ||
    (activeUser?.email ? activeUser.email.split("@")[0] : "Meyyurai User");
  const displayEmail = profile?.email || activeUser?.email || "";
  const displayPhone =
    profile?.phone_number ||
    activeUser?.phone ||
    activeUser?.user_metadata?.phone_number ||
    "";
  const authProvider =
    profile?.auth_provider || activeUser?.auth_provider || "email";
  const createdAt = profile?.created_at || activeUser?.created_at;

  return (
    <div className="animate-fade-up max-w-4xl mx-auto pb-8">
      <ScreenHeader eyebrow={t("profile.section.you")} title={t("nav.profile")} />

      {/* User Account Summary Card */}
      <section className="px-5">
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-soft space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {profile?.profile_picture ? (
                <img
                  src={profile.profile_picture}
                  alt={displayName}
                  className="h-16 w-16 rounded-full object-cover border border-border"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary text-xl font-bold">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-bold text-foreground">
                    {displayName}
                  </h2>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    {authProvider === "google" ? "Google Account" : "Email & Password"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" /> {displayEmail}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditForm({
                  full_name: displayName,
                  phone_number: displayPhone,
                });
                setEditOpen(true);
              }}
              className="rounded-full h-9 px-4 text-xs font-semibold shrink-0"
            >
              <Pencil className="w-3.5 h-3.5 mr-1.5" /> {t("profile.editBtn")}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-border text-xs">
            <div className="flex items-center gap-2.5 text-muted-foreground">
              <Phone className="w-4 h-4 text-primary shrink-0" />
              <span>
                {t("profile.phoneLabel")}:{" "}
                <strong className="text-foreground">
                  {displayPhone || t("profile.notAdded")}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-muted-foreground">
              <Calendar className="w-4 h-4 text-primary shrink-0" />
              <span>
                {t("profile.createdLabel")}:{" "}
                <strong className="text-foreground">
                  {formatCreatedAt(createdAt)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Language */}
      <Group title={t("profile.section.language")}>
        <Row icon={Languages} label={t("profile.preferredLang")} last>
          <Select value={lang} onValueChange={(v) => onLangChange(v as Lang)}>
            <SelectTrigger className="h-9 w-36 rounded-lg">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l.code} value={l.code}>
                  {l.native}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Row>
      </Group>

      {/* Emergency contacts */}
      <section className="mt-6 px-5">
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {t("profile.section.contacts")}
          </h2>
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1 text-xs font-medium text-primary"
          >
            <Plus className="h-3.5 w-3.5" /> {t("profile.add")}
          </button>
        </div>
        <ul className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          {contacts.length === 0 && (
            <li className="px-4 py-4 text-xs text-muted-foreground">
              {t("profile.noContacts")}
            </li>
          )}
          {contacts.map((c, idx) => (
            <li
              key={c.id}
              className={`flex items-center gap-3 px-4 py-3.5 ${idx !== contacts.length - 1 ? "border-b border-border" : ""}`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-foreground">
                <Users className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{c.name}</p>
                <p className="text-xs text-muted-foreground">
                  {c.phone}
                  {c.relationship ? ` · ${c.relationship}` : ""}
                </p>
              </div>
              <button
                onClick={() => onRemoveContact(c.id)}
                aria-label="Remove"
                className="text-muted-foreground hover:text-emergency"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Permissions */}
      <Group title={t("profile.section.permissions")}>
        <Row icon={MapPin} label={t("profile.location")} desc={t("profile.locationDesc")}>
          <Button
            size="sm"
            variant="outline"
            className="h-8 rounded-full"
            onClick={() => requestLocation()}
          >
            {t("profile.allow")}
          </Button>
        </Row>
        <Row icon={Mic} label={t("profile.microphone")} desc={t("profile.microphoneDesc")}>
          <Button
            size="sm"
            variant="outline"
            className="h-8 rounded-full"
            onClick={() => requestMicrophone()}
          >
            {t("profile.allow")}
          </Button>
        </Row>
        <Row icon={Camera} label={t("profile.camera")} desc={t("profile.cameraDesc")}>
          <Button
            size="sm"
            variant="outline"
            className="h-8 rounded-full"
            onClick={() => requestCamera()}
          >
            {t("profile.allow")}
          </Button>
        </Row>
        <Row icon={Bell} label={t("profile.notifications")} desc={t("profile.notificationsDesc")} last>
          <Button
            size="sm"
            variant="outline"
            className="h-8 rounded-full"
            onClick={() => requestNotifications()}
          >
            {t("profile.allow")}
          </Button>
        </Row>
      </Group>

      {/* Preferences */}
      <Group title={t("profile.section.preferences")}>
        <Row icon={Moon} label={t("profile.darkMode")} last>
          <Switch checked={dark} onCheckedChange={setDark} />
        </Row>
      </Group>

      {/* Account & Security */}
      <Group title={t("profile.section.account")}>
        <Row
          icon={UserRound}
          label={t("profile.editMenu")}
          desc={t("profile.editMenuDesc")}
          onClick={() => {
            setEditForm({
              full_name: displayName,
              phone_number: displayPhone,
            });
            setEditOpen(true);
          }}
        />
        {authProvider === "google" ? (
          <Row
            icon={KeyRound}
            label="Password & Sign-In"
            desc="Managed securely via Google OAuth"
          />
        ) : (
          <Row icon={KeyRound} label={t("profile.changePw")} onClick={() => setPwOpen(true)} />
        )}
        <Row icon={FolderOpen} label="Privacy & security" desc="Row-Level Security isolated to your account" />
        <Row icon={ShieldCheck} label="Additional emergency setup" desc="Emergency & language onboarding preferences" onClick={() => navigate({ to: "/onboarding" })} last />
      </Group>

      <div className="px-5 mt-6 space-y-2">
        <Button variant="outline" className="w-full h-11 rounded-full" onClick={onSignOut}>
          <LogOut className="h-4 w-4 mr-2" /> {t("profile.logout")}
        </Button>
        <Button
          variant="ghost"
          className="w-full h-11 rounded-full text-emergency hover:text-emergency hover:bg-emergency/10"
          onClick={() => setDelOpen(true)}
        >
          <Trash2 className="h-4 w-4 mr-2" /> {t("profile.deleteAcc")}
        </Button>
      </div>

      {/* Edit profile dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>Edit Profile Details</DialogTitle>
            <DialogDescription>
              Updates sync across your Meyyurai profile and sessions.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="edit-full-name">Full Name</Label>
              <Input
                id="edit-full-name"
                value={editForm.full_name}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, full_name: e.target.value }))
                }
                className="mt-1 h-10 rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="edit-phone">Phone Number</Label>
              <Input
                id="edit-phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={editForm.phone_number}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, phone_number: e.target.value }))
                }
                className="mt-1 h-10 rounded-xl"
              />
            </div>
            <div>
              <Label>Registered Email</Label>
              <Input
                value={displayEmail}
                disabled
                className="mt-1 h-10 rounded-xl bg-muted text-muted-foreground"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} className="rounded-full">
              {t("common.cancel")}
            </Button>
            <Button onClick={onSaveProfile} disabled={busy} className="rounded-full">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : t("profile.saveChanges")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add contact */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>Add emergency contact</DialogTitle>
            <DialogDescription>We'll alert this person on SOS.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Name</Label>
              <Input
                value={newContact.name}
                onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                className="mt-1 h-10 rounded-xl"
              />
            </div>
            <div>
              <Label>Phone</Label>
              <Input
                type="tel"
                value={newContact.phone}
                onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                className="mt-1 h-10 rounded-xl"
              />
            </div>
            <div>
              <Label>Relationship (optional)</Label>
              <Input
                value={newContact.relationship}
                onChange={(e) => setNewContact({ ...newContact, relationship: e.target.value })}
                className="mt-1 h-10 rounded-xl"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)} className="rounded-full">
              {t("common.cancel")}
            </Button>
            <Button onClick={onAddContact} disabled={busy} className="rounded-full">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change password */}
      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
          </DialogHeader>
          <div>
            <Label>New password</Label>
            <Input
              type="password"
              minLength={8}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="mt-1 h-10 rounded-xl"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPwOpen(false)} className="rounded-full">
              {t("common.cancel")}
            </Button>
            <Button
              onClick={onChangePassword}
              disabled={busy || newPw.length < 8}
              className="rounded-full"
            >
              Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete account */}
      <Dialog open={delOpen} onOpenChange={setDelOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              This permanently removes your profile, contacts, conversations, and logs. This cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDelOpen(false)} className="rounded-full">
              {t("common.cancel")}
            </Button>
            <Button
              onClick={onDeleteAccount}
              disabled={busy}
              className="rounded-full bg-emergency text-emergency-foreground hover:bg-emergency/90"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 px-5">
      <h2 className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {title}
      </h2>
      <ul className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        {children}
      </ul>
    </section>
  );
}

function Row({
  icon: Icon,
  label,
  desc,
  children,
  onClick,
  last,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  desc?: string;
  children?: React.ReactNode;
  onClick?: () => void;
  last?: boolean;
}) {
  const inner = (
    <div className={`flex items-center gap-3 px-4 py-3.5 ${!last ? "border-b border-border" : ""}`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <div className="flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {desc ? <p className="text-xs text-muted-foreground">{desc}</p> : null}
      </div>
      {children ?? <ChevronRight className="h-4 w-4 text-muted-foreground" />}
    </div>
  );
  return (
    <li>
      {onClick ? (
        <button onClick={onClick} className="w-full text-left">
          {inner}
        </button>
      ) : (
        inner
      )}
    </li>
  );
}
