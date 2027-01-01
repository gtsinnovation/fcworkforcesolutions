import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { CalendarDays, Clock, Users, AlertTriangle, Phone } from "lucide-react";
import { SERVICE_CATALOG } from "@/lib/fcws";

export default function ClientPortal() {
  const [user, setUser] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [clients, setClients] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const u = await base44.auth.me();
        if (cancelled) return;
        setUser(u);

        // Only this family's own records: the portal is scoped by the family
        // email stored on the client record, never by a global list.
        const email = String(u?.email || "").toLowerCase();
        if (email) {
          const [clientPage, schedPage, incPage] = await Promise.all([
            base44.entities.Client.filter({ email }),
            base44.entities.ScheduleEntry.filter({ clientEmail: email }, { sort: "date", limit: 200 }),
            base44.entities.IncidentReport.filter({ clientEmail: email }, { sort: "-created_date", limit: 10 }),
          ]);
          if (cancelled) return;
          setClients(Array.isArray(clientPage) ? clientPage : clientPage?.items || []);
          setSchedules(schedPage?.items || []);
          setIncidents(incPage?.items || []);
        }
      } catch {
        // Leave the portal empty rather than showing another family's data.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const todaySchedule = schedules.filter(s => s.date === today);
  const upcoming = schedules
    .filter(s => s.date > today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  if (loading) {
    return <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-muted border-t-secondary rounded-full animate-spin" /></div>;
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-heading font-bold text-2xl text-primary">Family Portal</h1>
        <p className="text-sm text-muted-foreground">Welcome, {user?.full_name || user?.email}</p>
      </div>

      {clients.length === 0 ? (
        <div className="care-card text-center py-12 mb-6">
          <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <h2 className="font-heading font-semibold text-lg text-primary mb-2">Your family account isn't linked yet</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Call the care office so we can connect this email address to your loved one's record. Visits and
            notifications will appear here as soon as it's linked.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3 mb-6">
            <div className="care-card">
              <div className="flex items-center gap-3 mb-2"><CalendarDays className="w-5 h-5 text-secondary" /><span className="text-sm text-muted-foreground">Today's Visit</span></div>
              <div className="font-heading font-bold text-2xl text-primary">{todaySchedule.length}</div>
            </div>
            <div className="care-card">
              <div className="flex items-center gap-3 mb-2"><Clock className="w-5 h-5 text-secondary" /><span className="text-sm text-muted-foreground">Upcoming</span></div>
              <div className="font-heading font-bold text-2xl text-primary">{upcoming.length}</div>
            </div>
            <div className="care-card">
              <div className="flex items-center gap-3 mb-2"><Users className="w-5 h-5 text-secondary" /><span className="text-sm text-muted-foreground">Visits Scheduled</span></div>
              <div className="font-heading font-bold text-2xl text-primary">{schedules.length}</div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="care-card">
              <h3 className="font-heading font-semibold text-lg text-primary mb-4">Today's Care</h3>
              {todaySchedule.length === 0 ? (
                <p className="text-sm text-muted-foreground">No care visits scheduled for today.</p>
              ) : (
                <div className="space-y-3">
                  {todaySchedule.map(s => (
                    <div key={s.id} className="p-3 rounded-lg bg-muted/50 border border-border">
                      <p className="font-semibold text-sm text-primary">{s.startTime}–{s.endTime}</p>
                      <p className="text-sm text-muted-foreground">{SERVICE_CATALOG.find(sv => sv.slug === s.service)?.title || s.service}</p>
                      {s.notes && <p className="text-xs text-muted-foreground mt-1">{s.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="care-card">
              <h3 className="font-heading font-semibold text-lg text-primary mb-4">Upcoming Visits</h3>
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">No upcoming visits scheduled.</p>
              ) : (
                <div className="space-y-3">
                  {upcoming.map(s => (
                    <div key={s.id} className="p-3 rounded-lg bg-muted/50 border border-border">
                      <p className="font-semibold text-sm text-primary">{new Date(s.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
                      <p className="text-sm text-muted-foreground">{s.startTime}–{s.endTime} · {SERVICE_CATALOG.find(sv => sv.slug === s.service)?.title || s.service}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <div className="care-card mt-6 bg-primary text-primary-foreground">
        <h3 className="font-heading font-semibold text-lg mb-3">Need Help?</h3>
        <p className="text-sm text-primary-foreground/80 mb-4">If you have an urgent concern about your loved one's care, don't hesitate to reach out.</p>
        <div className="flex flex-wrap gap-3">
          <a href="tel:+231889887976" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-secondary-foreground text-sm font-semibold hover:opacity-90 transition-opacity">
            <Phone className="w-4 h-4" /> Call Care Office
          </a>
        </div>
      </div>

      {incidents.length > 0 && (
        <div className="care-card mt-6">
          <h3 className="font-heading font-semibold text-lg text-primary mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-secondary" /> Recent Notifications
          </h3>
          <div className="space-y-2">
            {incidents.slice(0, 3).map(inc => (
              <div key={inc.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
                <AlertTriangle className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-foreground flex-1">Regarding: {inc.clientName}</span>
                <span className="text-xs text-muted-foreground">{new Date(inc.created_date).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}