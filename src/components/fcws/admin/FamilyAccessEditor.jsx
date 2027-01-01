import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mail, Loader2 } from "lucide-react";

// Links a family login to a client record. Saving the email also stamps it on
// that client's scheduled visits, which is what the Family Portal reads.
export default function FamilyAccessEditor({ client, onSaved }) {
  const [email, setEmail] = useState(client.email || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(e) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (clean && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) {
      setError("Enter a valid email address.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await base44.entities.Client.update(client.id, { email: clean });

      const page = await base44.entities.ScheduleEntry.filter({ clientId: client.id }, { limit: 500 });
      const entries = page?.items || [];
      if (entries.length) {
        await base44.entities.ScheduleEntry.bulkUpdate(
          entries.map(entry => ({ id: entry.id, clientEmail: clean }))
        );
      }
      onSaved?.();
    } catch (err) {
      setError(err.message || "Could not save the family email.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-2">
      <p className="text-xs font-semibold text-muted-foreground uppercase">Family Email (portal)</p>
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary" />
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="family@example.com"
            className="pl-9"
            aria-label="Family email for portal access"
          />
        </div>
        <Button type="submit" disabled={saving} size="sm" className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
        </Button>
      </div>
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          {client.email ? "This family can sign in and see their own visits." : "No family login linked yet."}
        </p>
      )}
    </form>
  );
}