"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

const tabs = ["Overview", "AI Campaign Creator", "Creative Studio", "Email Marketing", "Audience Manager", "Audience Segments", "Audience Comparison", "Audience Health", "Consent Review", "Social Media", "Meta Ads", "Leads & Analytics", "Draft Library", "Campaign Calendar", "Review Queue", "Campaign Manager"];
type CloudCampaign = { id: string; business: string; channel: string; goal: string; content: string; status: "draft" | "in_review" | "approved"; scheduled_for: string | null; created_at: string; updated_at: string };
type StoredDraft = { id: string; business: string; channel: string; goal: string; content: string; createdAt: string };
const DRAFTS_KEY = "orbi-ai-marketing-drafts-v3";
const initial = { business: "Moray Training Club", channel: "Email", tone: "Friendly", goal: "" };

export default function AIMarketingEngine() {
  const [tab, setTab] = useState("Overview");
  const [form, setForm] = useState(initial);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [session, setSession] = useState<"checking" | "signed-in" | "signed-out">("checking");
  const [token, setToken] = useState("");
  const [saved, setSaved] = useState<StoredDraft[]>([]);
  const [contexts, setContexts] = useState<{id: string; name: string}[]>([]);
  const [notice, setNotice] = useState("");
  const [cloud, setCloud] = useState<CloudCampaign[]>([]);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudError, setCloudError] = useState("");
  const [schedule, setSchedule] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [businessFilter, setBusinessFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [channelFilter, setChannelFilter] = useState("All");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailPreheader, setEmailPreheader] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailCta, setEmailCta] = useState("");
  const [emailCtaUrl, setEmailCtaUrl] = useState("");
  const [emailAudience, setEmailAudience] = useState("");
  const [emailIdeas, setEmailIdeas] = useState<string[]>([]);
  const [emailPreview, setEmailPreview] = useState<"desktop" | "mobile">("desktop");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [emailEditingId, setEmailEditingId] = useState<string | null>(null);

  type AudienceRow = { id: string; name: string; profileCount: number; manualCount: number };
  const [audienceOrg, setAudienceOrg] = useState("");
  const [audiences, setAudiences] = useState<AudienceRow[]>([]);
  const [audienceBusy, setAudienceBusy] = useState(false);
  const [audienceError, setAudienceError] = useState("");
  const [audienceSearch, setAudienceSearch] = useState("");
  type InsightRow = { maskedEmail: string; source: string; status: string; duplicate: boolean };
  type Insight = { audience: string; total: number; uniqueAddresses: number; duplicateEntries: number; suppressedEntries: number; verifiedEligible: number; eligibilityNote: string; rows: InsightRow[] };
  const [insight, setInsight] = useState<Insight | null>(null);
  const [insightBusy, setInsightBusy] = useState(false);
  const [insightError, setInsightError] = useState("");
  const [insightSearch, setInsightSearch] = useState("");
  type Segment = { id: string; organisation_id: string; list_id: string; name: string; filter_status: string; created_at: string };
  const [segments, setSegments] = useState<Segment[]>([]);
  const [segmentName, setSegmentName] = useState("");
  const [segmentList, setSegmentList] = useState("");
  const [segmentStatus, setSegmentStatus] = useState("all");
  const [segmentError, setSegmentError] = useState("");
  const [segmentBusy, setSegmentBusy] = useState(false);
  async function segmentRequest(method: "GET" | "POST" | "DELETE", body?: Record<string, string>) {
    if (!token || !audienceOrg) return;
    setSegmentBusy(true); setSegmentError("");
    try {
      const url = `/api/internal/ai-marketing/segments?organisationId=${encodeURIComponent(audienceOrg)}`;
      const res = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify({ ...body, organisationId: audienceOrg }) : undefined, cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Segment request failed");
      if (method === "GET") setSegments(json.segments || []);
      else { setNotice(method === "POST" ? "Segment definition saved. No contacts were changed." : "Segment definition deleted."); await segmentRequestRefresh(audienceOrg); }
    } catch (e) { setSegmentError(e instanceof Error ? e.message : "Segment request failed"); }
    finally { setSegmentBusy(false); }
  }
  async function segmentRequestRefresh(orgId: string) {
    const res = await fetch(`/api/internal/ai-marketing/segments?organisationId=${encodeURIComponent(orgId)}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const json = await res.json();
    if (res.ok) setSegments(json.segments || []);
  }
  async function inspectAudience(listId: string) {
    if (!token || !audienceOrg) return;
    setInsight(null); setInsightError(""); setInsightSearch(""); setInsightBusy(true);
    try {
      const qs = new URLSearchParams({ organisationId: audienceOrg, listId });
      const response = await fetch(`/api/internal/ai-marketing/audience-insights?${qs}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Could not inspect audience");
      setInsight(json as Insight);
    } catch (e) { setInsightError(e instanceof Error ? e.message : "Could not inspect audience"); }
    finally { setInsightBusy(false); }
  }


  type Comparison = { first: { name: string; entries: number; unique: number }; second: { name: string; entries: number; unique: number }; shared: number; firstOnly: number; secondOnly: number; union: number; firstDuplicates: number; secondDuplicates: number; note: string };
  const [compareFirst, setCompareFirst] = useState("");
  const [compareSecond, setCompareSecond] = useState("");
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [compareBusy, setCompareBusy] = useState(false);
  const [compareError, setCompareError] = useState("");
  async function compareAudiences() {
    setComparison(null); setCompareError("");
    if (!token || !audienceOrg || !compareFirst || !compareSecond || compareFirst === compareSecond) { setCompareError("Choose two different audiences."); return; }
    setCompareBusy(true);
    try {
      const qs = new URLSearchParams({ organisationId: audienceOrg, firstListId: compareFirst, secondListId: compareSecond });
      const response = await fetch(`/api/internal/ai-marketing/audience-comparison?${qs}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Audience comparison failed");
      setComparison(json as Comparison);
    } catch (e) { setCompareError(e instanceof Error ? e.message : "Audience comparison failed"); }
    finally { setCompareBusy(false); }
  }

  type ConsentAudit = { listsInspected: number; entries: number; uniqueAddresses: number; crossListOverlapEntries: number; missingEmailEntries: number; duplicateWithinListEntries: number; suppressedUniqueAddresses: number; profileOptOutUniqueAddresses: number; consentEvidenceVerified: number; consentEvidenceUnverified: number; note: string; perList: { id: string; name: string; entries: number; unique: number; missing: number; duplicateEntries: number }[] };
  const [consentAudit, setConsentAudit] = useState<ConsentAudit | null>(null);
  const [consentBusy, setConsentBusy] = useState(false);
  const [consentError, setConsentError] = useState("");
  async function runConsentAudit() {
    setConsentAudit(null); setConsentError("");
    if (!token || !audienceOrg) { setConsentError("Choose an organisation first."); return; }
    setConsentBusy(true);
    try {
      const qs = new URLSearchParams({ organisationId: audienceOrg });
      const res = await fetch(`/api/internal/ai-marketing/consent-audit?${qs}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Consent audit failed");
      setConsentAudit(data as ConsentAudit);
    } catch (e) { setConsentError(e instanceof Error ? e.message : "Consent audit failed"); }
    finally { setConsentBusy(false); }
  }

  type HealthItem = { id: string; name: string; total: number; uniqueAddresses: number; duplicateEntries: number; suppressedEntries: number; missingAddresses: number; unverifiedEntries: number; verifiedEligible: number };
  const [healthItems, setHealthItems] = useState<HealthItem[]>([]);
  const [healthBusy, setHealthBusy] = useState(false);
  const [healthError, setHealthError] = useState("");
  const [healthChecked, setHealthChecked] = useState(false);
  async function inspectAudienceHealth() {
    setHealthItems([]); setHealthError(""); setHealthChecked(false);
    if (!token || !audienceOrg || !audiences.length) { setHealthError("Select an organisation with audiences first."); return; }
    if (audiences.length > 20) { setHealthError("This health view supports up to 20 lists per run. No partial organisation summary is shown."); return; }
    setHealthBusy(true);
    try {
      const results: HealthItem[] = [];
      for (const audience of audiences) {
        const qs = new URLSearchParams({ organisationId: audienceOrg, listId: audience.id });
        const response = await fetch(`/api/internal/ai-marketing/audience-insights?${qs}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const json = await response.json();
        if (!response.ok) throw new Error(`${audience.name}: ${json.error || "Inspection failed"}. No partial summary is displayed.`);
        const data = json as Insight;
        results.push({ id: audience.id, name: audience.name, total: data.total, uniqueAddresses: data.uniqueAddresses,
          duplicateEntries: data.duplicateEntries, suppressedEntries: data.suppressedEntries,
          missingAddresses: data.rows.filter(r => r.status === "Missing address").length,
          unverifiedEntries: data.rows.filter(r => r.status === "Consent unverified").length,
          verifiedEligible: data.verifiedEligible });
      }
      setHealthItems(results); setHealthChecked(true);
    } catch (e) { setHealthItems([]); setHealthError(e instanceof Error ? e.message : "Health inspection failed"); }
    finally { setHealthBusy(false); }
  }

  async function loadAudiences(orgId: string) {
    setAudienceOrg(orgId);
    setAudiences([]);
    setHealthItems([]); setHealthError(""); setHealthChecked(false);
    setCompareFirst(""); setCompareSecond(""); setComparison(null); setCompareError("");
    setSegments([]);
    setInsight(null);
    setInsightError("");
    setAudienceError("");
    if (!orgId) return;
    if (!token) { setAudienceError("Sign in to load audiences."); return; }
    setAudienceBusy(true);
    try {
      const request = async (table: string, columns: string) => {
        const response = await fetch("/api/agency/email/data", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ organisationId: orgId, table, operation: "select", columns }),
          cache: "no-store",
        });
        const json = await response.json();
        if (!response.ok || !Array.isArray(json.data)) throw new Error(json.error || "Unable to load audiences");
        return json.data as Record<string, unknown>[];
      };
      const lists = await request("subscriber_lists", "*");
      // Counts are membership totals, NOT verified marketing-consent counts.
      const [profiles, manual] = await Promise.all([
        request("profile_subscriber_lists", "list_id,profile_id,profiles:profiles(email)"),
        request("campaign_list_emails", "list_id,id,email"),
      ]);
      void segmentRequestRefresh(orgId);
      setAudiences(lists.map(row => ({
        id: String(row.id), name: String(row.name || "Unnamed audience"),
        profileCount: profiles.filter(p => p.list_id === row.id).length,
        manualCount: manual.filter(m => m.list_id === row.id).length,
      })));
    } catch (e) {
      setAudienceError(e instanceof Error ? e.message : "Unable to load audiences");
    } finally { setAudienceBusy(false); }
  }




  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFTS_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setSaved(parsed.filter((v): v is StoredDraft =>
          typeof v === "object" && v !== null && typeof v.id === "string" && typeof v.content === "string"
        ).slice(0, 100));
      }
    } catch { setNotice("Saved drafts could not be loaded from this browser."); }
  }, []);

  function persistDrafts(next: StoredDraft[]) {
    setSaved(next);
    try { localStorage.setItem(DRAFTS_KEY, JSON.stringify(next)); }
    catch { setNotice("Browser storage is full or unavailable. Export your drafts to keep them."); }
  }

  function saveDraft() {
    if (!draft.trim()) return;
    const item: StoredDraft = { id: crypto.randomUUID(), business: form.business,
      channel: form.channel, goal: form.goal, content: draft, createdAt: new Date().toISOString() };
    persistDrafts([item, ...saved].slice(0, 100));
    setNotice("Draft saved to this browser. Export a backup if needed.");
  }

  function exportDrafts() {
    const blob = new Blob([JSON.stringify(saved, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "orbi-marketing-drafts.json"; link.click();
    URL.revokeObjectURL(url);
  }


  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) { setSession("signed-out"); return; }
    const supabase = createBrowserClient(url, anon);
    supabase.auth.getSession().then(({ data }) => {
      setToken(data.session?.access_token || "");
      setSession(data.session ? "signed-in" : "signed-out");
    });
    supabase.auth.getSession().then(async ({ data }) => {
      const accessToken = data.session?.access_token;
      if (!accessToken) return;
      try {
        const response = await fetch("/api/agency/contexts", { headers: { Authorization: `Bearer ${accessToken}` } });
        if (response.ok) {
          const json = await response.json();
          setContexts(Array.isArray(json.contexts) ? json.contexts.map((c: {id: string; name: string}) => ({ id: c.id, name: c.name })) : []);
        }
      } catch { /* Business list is optional; drafts remain available. */ }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, value) => {
      setToken(value?.access_token || "");
      setSession(value ? "signed-in" : "signed-out");
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function cloudRequest(method: string, payload?: object) {
    const response = await fetch("/api/internal/ai-marketing/campaigns", {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Campaign request failed");
    return result;
  }

  async function loadCloud() {
    if (!token) return;
    setCloudBusy(true); setCloudError("");
    try { const result = await cloudRequest("GET"); setCloud(result.campaigns || []); setCloudLoaded(true); }
    catch (e) { setCloudError(e instanceof Error ? e.message : "Could not load campaigns"); }
    finally { setCloudBusy(false); }
  }

  useEffect(() => { if (token) void loadCloud(); else { setCloud([]); setCloudLoaded(false); } }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveCloud() {
    if (!draft.trim() || !form.business.trim()) return;
    setCloudBusy(true); setCloudError("");
    try {
      await cloudRequest(editingId ? "PATCH" : "POST", {
        ...(editingId ? { id: editingId } : {}), business: form.business, channel: form.channel,
        goal: form.goal, content: draft, scheduled_for: schedule ? new Date(schedule).toISOString() : null,
      });
      setEditingId(null); setNotice("Campaign saved to Supabase. No messages were sent.");
      await loadCloud();
    } catch (e) { setCloudError(e instanceof Error ? e.message : "Could not save campaign"); }
    finally { setCloudBusy(false); }
  }

  async function changeStatus(id: string, status: CloudCampaign["status"]) {
    setCloudBusy(true); setCloudError("");
    try { await cloudRequest("PATCH", { id, status }); await loadCloud(); }
    catch (e) { setCloudError(e instanceof Error ? e.message : "Status update failed"); }
    finally { setCloudBusy(false); }
  }

  async function deleteCloud(id: string) {
    if (!window.confirm("Permanently delete this saved campaign?")) return;
    setCloudBusy(true); setCloudError("");
    try { await cloudRequest("DELETE", { id }); await loadCloud(); }
    catch (e) { setCloudError(e instanceof Error ? e.message : "Delete failed"); }
    finally { setCloudBusy(false); }
  }

  async function duplicateCloud(item: CloudCampaign) {
    if (cloudBusy) return;
    setCloudBusy(true); setCloudError("");
    try {
      await cloudRequest("POST", {
        business: item.business, channel: item.channel,
        goal: item.goal, content: item.content, scheduled_for: null,
      });
      setNotice("Campaign duplicated as a new draft. Nothing was sent.");
      await loadCloud();
    } catch (e) { setCloudError(e instanceof Error ? e.message : "Could not duplicate campaign"); }
    finally { setCloudBusy(false); }
  }

  function exportCloud() {
    const data = cloud.map(({ id, business, channel, goal, content, status, scheduled_for, created_at, updated_at }) =>
      ({ id, business, channel, goal, content, status, scheduled_for, created_at, updated_at }));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "orbi-marketing-campaigns-backup.json"; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function editCloud(item: CloudCampaign) {
    setForm({ business: item.business, channel: item.channel, goal: item.goal, tone: "Friendly" });
    setDraft(item.content); setEditingId(item.id);
    setSchedule(item.scheduled_for ? new Date(item.scheduled_for).toISOString().slice(0, 16) : "");
    setTab("AI Campaign Creator");
  }

  async function generate() {
    setBusy(true); setError(""); setDraft(""); setEditingId(null);
    try {
      const response = await fetch("/api/internal/ai-marketing/generate", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to generate draft");
      setDraft(data.draft);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setBusy(false); }
  }

  function emailContent() {
    return [
      `Email Subject: ${emailSubject.trim()}`,
      `Email Preview: ${emailPreheader.trim()}`,
      `Audience (planning only): ${emailAudience.trim() || "Not selected"}`,
      "", "Email Body:", emailBody.trim(), "",
      `CTA: ${emailCta.trim()}`,
      `CTA URL: ${emailCtaUrl.trim()}`,
    ].join("\n");
  }

  async function generateEmail() {
    setEmailBusy(true); setEmailError("");
    try {
      const response = await fetch("/api/internal/ai-marketing/email-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ business: form.business, goal: form.goal, tone: form.tone, audience: emailAudience }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not generate email");
      setEmailSubject(result.subject);
      setEmailPreheader(result.preheader);
      setEmailBody(result.body);
      setEmailCta(result.cta);
      setEmailIdeas(result.subjects);
      setNotice("AI email draft generated. Review all claims and links before use.");
    } catch (e) { setEmailError(e instanceof Error ? e.message : "Could not generate email"); }
    finally { setEmailBusy(false); }
  }

  async function saveEmail() {
    if (!emailSubject.trim() || !emailBody.trim() || !form.business.trim() || !form.goal.trim()) {
      setEmailError("Business, campaign goal, subject and email body are required."); return;
    }
    if (emailCtaUrl.trim()) {
      try { const u = new URL(emailCtaUrl); if (!["https:", "http:"].includes(u.protocol)) throw new Error(); }
      catch { setEmailError("Enter a valid http(s) CTA URL."); return; }
    }
    setCloudBusy(true); setEmailError("");
    try {
      await cloudRequest(emailEditingId ? "PATCH" : "POST", {
        ...(emailEditingId ? { id: emailEditingId } : {}),
        business: form.business.trim(), channel: "Email", goal: form.goal.trim(), content: emailContent(),
      });
      setEmailEditingId(null);
      setNotice("Email saved as an ORBI planning draft in Supabase. No emails were sent or queued.");
      await loadCloud();
    } catch (e) { setEmailError(e instanceof Error ? e.message : "Could not save email"); }
    finally { setCloudBusy(false); }
  }

  function openEmail(item: CloudCampaign) {
    const extract = (key: string) => item.content.split("\n").find(line => line.startsWith(key))?.slice(key.length).trim() || "";
    setForm({ business: item.business, channel: "Email", tone: "Friendly", goal: item.goal });
    setEmailSubject(extract("Email Subject:"));
    setEmailPreheader(extract("Email Preview:"));
    setEmailAudience(extract("Audience (planning only):"));
    setEmailCta(extract("CTA:"));
    setEmailCtaUrl(extract("CTA URL:"));
    const body = item.content.split("Email Body:\n")[1]?.split("\n\nCTA:")[0];
    setEmailBody(body || item.content);
    setEmailEditingId(item.id);
    setTab("Email Marketing");
  }

  const filteredCloud = cloud.filter(c =>
    (businessFilter === "All" || c.business === businessFilter) &&
    (statusFilter === "All" || c.status === statusFilter) &&
    (channelFilter === "All" || c.channel === channelFilter) &&
    (!search.trim() || `${c.business} ${c.channel} ${c.goal} ${c.content}`.toLowerCase().includes(search.trim().toLowerCase()))
  );
  const businesses = [...new Set(cloud.map(c => c.business))].sort();

  const field = "w-full rounded-xl border border-[#E5E7E4] bg-white px-4 py-3 text-[#1E2A27] outline-none focus:border-[#0F3D32]";
  const card = "rounded-2xl border border-[#E5E7E4] bg-white p-6 shadow-sm";
  return (
    <main className="min-h-screen bg-[#FAFAF8] px-5 py-10 text-[#1E2A27] md:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div><p className="mb-2 text-xs font-bold uppercase tracking-[.2em] text-[#0F3D32]">ORBI / Internal workspace</p>
            <h1 className="text-3xl font-bold md:text-4xl">AI Marketing Engine</h1>
            <p className="mt-2 text-[#66716D]">Plan, create and review campaigns in one place.</p></div>
          <span className="rounded-full bg-[#E6F0EC] px-4 py-2 text-xs font-semibold text-[#0F3D32]">Draft-first workspace</span>
        </div>
        <nav aria-label="Marketing engine sections" className="mb-6 flex flex-wrap gap-2">
          {tabs.map(item => <button key={item} onClick={() => setTab(item)} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === item ? "bg-[#0F3D32] text-white" : "border border-[#E5E7E4] bg-white text-[#1E2A27] hover:bg-[#E6F0EC]"}`}>{item}</button>)}
        </nav>
        {session === "checking" ? <div className={card}>Checking your ORBI session…</div> : session === "signed-out" ? <div className={card}>Sign in to ORBI first, then return to this page.</div> : <>
          {cloudError && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{cloudError}</p>}
          {tab === "Overview" && <div className="grid gap-5 md:grid-cols-3">
            <section className={card}><p className="text-sm text-[#66716D]">AI drafts saved this visit</p><p className="mt-3 text-4xl font-bold text-[#0F3D32]">{saved.length}</p><p className="mt-3 text-xs text-[#66716D]">Stored in this browser; export backups for safekeeping</p></section>
            <section className={card}><p className="text-sm text-[#66716D]">Live advertising spend</p><p className="mt-3 text-xl font-semibold">Not connected</p><p className="mt-3 text-xs text-[#66716D]">Meta Ads integration required</p></section>
            <section className={card}><p className="text-sm text-[#66716D]">Campaign delivery</p><p className="mt-3 text-xl font-semibold">Existing ORBI system</p><p className="mt-3 text-xs text-[#66716D]">No automatic sends from this workspace</p></section>
            <section className={card}><p className="text-sm text-[#66716D]">Supabase campaigns</p><p className="mt-3 text-4xl font-bold text-[#0F3D32]">{cloud.length}</p><p className="mt-3 text-xs text-[#66716D]">{cloudLoaded ? "Saved across devices" : "Not loaded"}</p></section>
            <section className={`${card} md:col-span-3`}><h2 className="text-xl font-bold">Start creating</h2><p className="mt-2 text-[#66716D]">Generate a campaign draft for MTC, Rooted or another client, then review it before using it in ORBI.</p><button className="mt-5 rounded-xl bg-[#0F3D32] px-5 py-3 font-semibold text-white" onClick={() => setTab("AI Campaign Creator")}>Create campaign →</button></section>
          </div>}
          {(tab === "AI Campaign Creator" || tab === "Creative Studio") && <div className="grid gap-6 lg:grid-cols-2">
            <section className={card}><h2 className="mb-5 text-xl font-bold">Campaign brief</h2><div className="space-y-4">
              <label className="block text-sm font-semibold">Business<input list="orbi-businesses" className={`${field} mt-2`} value={form.business} onChange={e => setForm({ ...form, business: e.target.value })} maxLength={100}/><datalist id="orbi-businesses">{contexts.map(c => <option key={c.id} value={c.name} />)}</datalist></label>
              <label className="block text-sm font-semibold">Channel<select className={`${field} mt-2`} value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value })}>{["Email", "Social", "Meta Ads"].map(v => <option key={v}>{v}</option>)}</select></label>
              <label className="block text-sm font-semibold">Tone<select className={`${field} mt-2`} value={form.tone} onChange={e => setForm({ ...form, tone: e.target.value })}>{["Friendly", "Professional", "Bold", "Energetic", "Warm"].map(v => <option key={v}>{v}</option>)}</select></label>
              <label className="block text-sm font-semibold">Goal and details<textarea className={`${field} mt-2 min-h-36`} placeholder="Describe your audience, offer, dates, key message and desired action…" value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value })} maxLength={1200}/></label>
              <button disabled={busy || !form.goal.trim()} onClick={generate} className="w-full rounded-xl bg-[#0F3D32] px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? "Generating…" : "Generate AI campaign draft"}</button>
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            </div></section>
            <section className={card}><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Your draft</h2>{draft && <div className="flex gap-2"><button className="rounded-lg border px-3 py-2 text-sm" onClick={() => navigator.clipboard.writeText(draft)}>Copy</button><button className="rounded-lg bg-[#E6F0EC] px-3 py-2 text-sm text-[#0F3D32]" onClick={saveDraft}>Save draft</button></div>}</div>
              {draft && <div className="mt-4 flex flex-wrap items-end gap-3"><label className="text-sm font-semibold">Planning date (optional)<input type="datetime-local" className={`${field} mt-2`} value={schedule} onChange={e => setSchedule(e.target.value)} /></label><button disabled={cloudBusy} onClick={saveCloud} className="rounded-xl bg-[#0F3D32] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{editingId ? "Update Supabase campaign" : "Save to Supabase"}</button>{editingId && <button onClick={() => setEditingId(null)} className="rounded-xl border px-4 py-3 text-sm">Save as new instead</button>}</div>}
              {draft ? <textarea aria-label="Editable campaign draft" className={`${field} mt-5 min-h-[420px] font-sans text-sm leading-7`} value={draft} onChange={e => setDraft(e.target.value)} /> : <p className="mt-5 text-[#66716D]">Your AI-generated campaign will appear here. Nothing is sent or published automatically.</p>}
            </section></div>}
          {tab === "Email Marketing" && <div className="space-y-5">
            <div className="rounded-xl border border-[#C9E0D6] bg-[#E6F0EC] p-4 text-sm text-[#0F3D32]">
              <strong>Safe drafting mode.</strong> Emails are saved only to the isolated marketing planning table. Audience is a planning note, not a live subscriber selection. No sends, scheduling, or delivery are enabled here.
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <section className={card}>
                <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">ORBI AI Email Builder</h2><span className="rounded-full bg-[#E6F0EC] px-3 py-1 text-xs font-semibold text-[#0F3D32]">Draft only</span></div>
                <div className="mt-5 space-y-4">
                  <label className="block text-sm font-semibold">Business<input className={`${field} mt-2`} maxLength={100} value={form.business} onChange={e => setForm({ ...form, business: e.target.value })} /></label>
                  <label className="block text-sm font-semibold">Tone<select className={`${field} mt-2`} value={form.tone} onChange={e => setForm({ ...form, tone: e.target.value })}>{["Friendly", "Professional", "Bold", "Energetic", "Warm"].map(t => <option key={t}>{t}</option>)}</select></label>
                  <label className="block text-sm font-semibold">Audience notes (not connected to subscribers)<input className={`${field} mt-2`} maxLength={200} placeholder="e.g. existing HYROX members who opted in" value={emailAudience} onChange={e => setEmailAudience(e.target.value)} /></label>
                  <label className="block text-sm font-semibold">Campaign brief<textarea className={`${field} mt-2 min-h-28`} maxLength={1200} placeholder="Describe your offer, dates, audience and desired outcome" value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value })} /></label>
                  <button disabled={emailBusy || !token || !form.business.trim() || !form.goal.trim()} onClick={generateEmail} className="w-full rounded-xl bg-[#0F3D32] px-4 py-3 font-semibold text-white disabled:opacity-50">{emailBusy ? "Generating email…" : "Generate AI email + subject options"}</button>
                  <label className="block text-sm font-semibold">Subject<input className={`${field} mt-2`} maxLength={180} value={emailSubject} onChange={e => setEmailSubject(e.target.value)} /></label>
                  {emailIdeas.length > 0 && <div><p className="mb-2 text-sm font-semibold">AI subject alternatives</p><div className="space-y-2">{emailIdeas.map((idea, i) => <button key={`${i}-${idea}`} onClick={() => setEmailSubject(idea)} className="block w-full rounded-lg border border-[#E5E7E4] p-3 text-left text-sm hover:bg-[#E6F0EC]">{idea}</button>)}</div></div>}
                  <label className="block text-sm font-semibold">Preview text<input className={`${field} mt-2`} maxLength={250} value={emailPreheader} onChange={e => setEmailPreheader(e.target.value)} /></label>
                  <label className="block text-sm font-semibold">Email body<textarea className={`${field} mt-2 min-h-72`} maxLength={15000} value={emailBody} onChange={e => setEmailBody(e.target.value)} /></label>
                  <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-semibold">Button text<input className={`${field} mt-2`} maxLength={100} value={emailCta} onChange={e => setEmailCta(e.target.value)} /></label><label className="block text-sm font-semibold">Button URL<input className={`${field} mt-2`} type="url" maxLength={1000} placeholder="https://" value={emailCtaUrl} onChange={e => setEmailCtaUrl(e.target.value)} /></label></div>
                  {emailError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{emailError}</p>}
                  <div className="flex flex-wrap gap-2"><button disabled={cloudBusy || !emailBody.trim()} onClick={saveEmail} className="rounded-xl bg-[#0F3D32] px-5 py-3 font-semibold text-white disabled:opacity-50">{cloudBusy ? "Saving…" : emailEditingId ? "Update email draft" : "Save email to Supabase"}</button><button onClick={() => { setEmailEditingId(null); setEmailSubject(""); setEmailPreheader(""); setEmailBody(""); setEmailCta(""); setEmailCtaUrl(""); setEmailIdeas([]); }} className="rounded-xl border px-4 py-3 text-sm">New draft</button></div>
                </div>
              </section>
              <section className={card}>
                <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Live preview</h2><div className="flex gap-2">{(["desktop", "mobile"] as const).map(v => <button key={v} onClick={() => setEmailPreview(v)} className={`rounded-lg px-3 py-2 text-sm ${emailPreview === v ? "bg-[#0F3D32] text-white" : "border"}`}>{v === "desktop" ? "Desktop" : "Mobile"}</button>)}</div></div>
                <div className={`mx-auto mt-5 overflow-hidden rounded-xl border border-[#E5E7E4] bg-[#F4F6F3] transition-all ${emailPreview === "mobile" ? "max-w-[375px]" : "max-w-full"}`}>
                  <div className="border-b bg-white p-4 text-sm"><p><strong>From:</strong> {form.business || "Your business"}</p><p className="mt-2"><strong>Subject:</strong> {emailSubject || "Your subject line"}</p><p className="mt-1 text-[#66716D]">{emailPreheader || "Preview text appears here"}</p></div>
                  <div className="bg-white px-6 py-10 text-center"><div className="mb-7 text-xs font-bold uppercase tracking-[.25em] text-[#0F3D32]">{form.business || "ORBI"}</div><div className="whitespace-pre-wrap break-words text-left text-sm leading-7 text-[#1E2A27]">{emailBody || "Your email copy will appear here when you generate or write a draft."}</div>{emailCta && <div className="mt-8"><span className="inline-block rounded-lg bg-[#0F3D32] px-6 py-3 text-sm font-semibold text-white">{emailCta}</span>{emailCtaUrl && <p className="mt-2 break-all text-xs text-[#66716D]">{emailCtaUrl}</p>}</div>}<p className="mt-10 border-t pt-5 text-xs text-[#66716D]">Preview only. Your live sending system must add the correct sender, address and unsubscribe information.</p></div>
                </div>
                <div className="mt-5 rounded-xl bg-[#F4F6F3] p-4 text-sm text-[#66716D]">This preview renders plain text safely; it is not production HTML. Existing ORBI email templates, subscriber consent and unsubscribe handling remain in the existing campaigns module.</div>
                <div className="mt-5"><h3 className="font-bold">Saved email drafts</h3><div className="mt-3 space-y-2">{cloud.filter(c => c.channel === "Email").slice(0, 20).map(c => <div key={c.id} className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"><div className="min-w-0"><p className="font-semibold">{c.business}</p><p className="truncate text-[#66716D]">{c.goal}</p></div><button onClick={() => openEmail(c)} className="shrink-0 rounded-lg bg-[#E6F0EC] px-3 py-2 text-[#0F3D32]">Edit email</button></div>)}{!cloud.some(c => c.channel === "Email") && <p className="text-sm text-[#66716D]">No saved email campaigns yet.</p>}</div></div>
              </section>
            </div>
          </div>}
          {tab === "Audience Manager" && <section className={card}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><h2 className="text-xl font-bold">Audience Manager</h2><p className="mt-2 text-sm text-[#66716D]">Read-only view of your existing ORBI email lists. No contacts are added, changed or emailed here.</p></div>
              <span className="rounded-full bg-[#E6F0EC] px-3 py-2 text-xs font-semibold text-[#0F3D32]">Read-only · No sending</span>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-[1fr_auto]">
              <label className="text-sm font-semibold">Client organisation
                <select className={`${field} mt-2`} value={audienceOrg} onChange={e => void loadAudiences(e.target.value)}>
                  <option value="">Select a client organisation</option>
                  {contexts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <button type="button" disabled={!audienceOrg || audienceBusy} onClick={() => void loadAudiences(audienceOrg)} className="self-end rounded-xl bg-[#0F3D32] px-5 py-3 font-semibold text-white disabled:opacity-50">{audienceBusy ? "Loading…" : "Refresh lists"}</button>
            </div>
            <label className="mt-4 block text-sm font-semibold">Search lists<input className={`${field} mt-2`} value={audienceSearch} onChange={e => setAudienceSearch(e.target.value)} placeholder="Search audience names" /></label>
            {audienceError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">{audienceError}</p>}
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {audiences.filter(a => a.name.toLowerCase().includes(audienceSearch.toLowerCase())).map(a => <div key={a.id} className="rounded-xl border border-[#E5E7E4] p-5">
                <h3 className="font-bold">{a.name}</h3><button type="button" disabled={insightBusy} onClick={() => void inspectAudience(a.id)} className="mt-2 rounded-lg bg-[#0F3D32] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Inspect contacts</button>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm"><div className="rounded-lg bg-[#F4F6F3] p-3"><p className="text-[#66716D]">Linked profiles</p><p className="mt-1 text-2xl font-bold text-[#0F3D32]">{a.profileCount}</p></div><div className="rounded-lg bg-[#F4F6F3] p-3"><p className="text-[#66716D]">Manual entries</p><p className="mt-1 text-2xl font-bold text-[#0F3D32]">{a.manualCount}</p></div></div>
              </div>)}
            </div>
            {insightBusy && <p className="mt-4 text-sm">Checking audience contacts and suppression records…</p>}
            {insightError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">{insightError}</p>}
            {insight && <div className="mt-5 rounded-xl border border-[#C9E0D6] p-5">
              <h3 className="text-lg font-bold">Audience Intelligence · {insight.audience}</h3>
              <p className="mt-2 text-sm text-[#66716D]">{insight.eligibilityNote}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-5">
                {[["Entries", insight.total], ["Unique addresses", insight.uniqueAddresses], ["Duplicate entries", insight.duplicateEntries], ["Suppressed entries", insight.suppressedEntries], ["Verified eligible", insight.verifiedEligible]].map(([label, count]) => <div key={String(label)} className="rounded-lg bg-[#F4F6F3] p-3"><p>{label}</p><strong className="text-xl text-[#0F3D32]">{count}</strong></div>)}
              </div>
              <label className="mt-4 block text-sm font-semibold">Search displayed contacts<input className={`${field} mt-2`} value={insightSearch} onChange={e => setInsightSearch(e.target.value)} placeholder="Search masked email or status" /></label>
              <div className="mt-3 max-h-80 overflow-auto rounded-lg border border-[#E5E7E4]">
                <table className="w-full text-left text-xs"><thead><tr className="bg-[#F4F6F3]"><th className="p-3">Contact</th><th className="p-3">Source</th><th className="p-3">Status</th><th className="p-3">Duplicate</th></tr></thead><tbody>
                  {insight.rows.filter(r => `${r.maskedEmail} ${r.status} ${r.source}`.toLowerCase().includes(insightSearch.toLowerCase())).map((r, i) => <tr key={i} className="border-t border-[#E5E7E4]"><td className="p-3">{r.maskedEmail}</td><td className="p-3">{r.source}</td><td className="p-3">{r.status}</td><td className="p-3">{r.duplicate ? "Yes" : "No"}</td></tr>)}
                </tbody></table>
              </div>
              <p className="mt-3 text-xs text-[#66716D]">Email addresses are masked. This view cannot send messages or change contacts.</p>
            </div>}
            {audienceOrg && !audienceBusy && !audienceError && audiences.length === 0 && <p className="mt-4 text-sm text-[#66716D]">No lists found for this organisation.</p>}
            <div className="mt-6 rounded-xl border border-[#C9E0D6] bg-[#E6F0EC] p-4 text-sm text-[#0F3D32]">
              <strong>Consent and suppression safety:</strong> These are list membership counts, not eligible-to-send totals. They do not verify consent, unsubscribe status or deduplicate contacts. Sending and audience assignment remain disabled in this workspace. Use the existing ORBI campaign controls for approved sending workflows.
            </div>
          </section>}
          {tab === "Audience Comparison" && <section className={card}>
            <h2 className="text-xl font-bold">Cross-Audience Intelligence</h2>
            <p className="mt-2 text-sm text-[#66716D]">Compare unique email addresses across two lists in the same organisation. Read-only analysis: no contacts are exported, changed or emailed.</p>
            <label className="mt-5 block text-sm font-semibold">Client organisation<select className={`${field} mt-2`} value={audienceOrg} onChange={e => void loadAudiences(e.target.value)}><option value="">Select a client organisation</option>{contexts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label className="text-sm font-semibold">First audience<select className={`${field} mt-2`} value={compareFirst} onChange={e => { setCompareFirst(e.target.value); setComparison(null); }}><option value="">Choose first list</option>{audiences.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
              <label className="text-sm font-semibold">Second audience<select className={`${field} mt-2`} value={compareSecond} onChange={e => { setCompareSecond(e.target.value); setComparison(null); }}><option value="">Choose second list</option>{audiences.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
            </div>
            <button type="button" disabled={compareBusy || !audienceOrg || !compareFirst || !compareSecond || compareFirst === compareSecond} onClick={() => void compareAudiences()} className="mt-4 rounded-xl bg-[#0F3D32] px-5 py-3 font-semibold text-white disabled:opacity-50">{compareBusy ? "Comparing…" : "Compare audiences"}</button>
            {audienceError && <p role="alert" className="mt-4 text-sm text-red-800">{audienceError}</p>}
            {compareError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">{compareError}</p>}
            {comparison && <div className="mt-6 rounded-xl border border-[#C9E0D6] p-5">
              <h3 className="font-bold">{comparison.first.name} vs {comparison.second.name}</h3>
              <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">{[
                ["Shared addresses", comparison.shared], ["Unique across both", comparison.union],
                [`Only in ${comparison.first.name}`, comparison.firstOnly], [`Only in ${comparison.second.name}`, comparison.secondOnly],
                [`${comparison.first.name} entries`, comparison.first.entries], [`${comparison.second.name} entries`, comparison.second.entries],
                [`${comparison.first.name} unique`, comparison.first.unique], [`${comparison.second.name} unique`, comparison.second.unique],
                [`${comparison.first.name} duplicate entries`, comparison.firstDuplicates], [`${comparison.second.name} duplicate entries`, comparison.secondDuplicates]
              ].map(([label, count]) => <div key={String(label)} className="rounded-lg bg-[#F4F6F3] p-3"><p className="text-xs text-[#66716D]">{label}</p><strong className="mt-1 block text-2xl text-[#0F3D32]">{count}</strong></div>)}</div>
              <p className="mt-4 text-sm text-[#66716D]">{comparison.note}</p>
            </div>}
          </section>}
          {tab === "Consent Review" && <section className={card}>
            <h2 className="text-xl font-bold">Consent &amp; Audience Quality Review</h2>
            <p className="mt-2 text-sm text-[#66716D]">Read-only evidence inventory. This is not a consent verification service and cannot authorise sending.</p>
            <label className="mt-5 block text-sm font-semibold">Client organisation<select className={`${field} mt-2`} value={audienceOrg} onChange={e => { setConsentAudit(null); void loadAudiences(e.target.value); }}><option value="">Select a client organisation</option>{contexts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <button type="button" disabled={!audienceOrg || consentBusy || audienceBusy} onClick={() => void runConsentAudit()} className="mt-4 rounded-xl bg-[#0F3D32] px-5 py-3 font-semibold text-white disabled:opacity-50">{consentBusy ? "Reviewing…" : "Run consent evidence review"}</button>
            {consentError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{consentError}</p>}
            {consentAudit && <div className="mt-6 space-y-5">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[
                ["Lists inspected", consentAudit.listsInspected], ["Entries across lists", consentAudit.entries],
                ["Unique addresses across lists", consentAudit.uniqueAddresses], ["Repeated across lists (extra entries)", consentAudit.crossListOverlapEntries],
                ["Missing email entries", consentAudit.missingEmailEntries], ["Within-list duplicate entries", consentAudit.duplicateWithinListEntries],
                ["Suppressed unique addresses", consentAudit.suppressedUniqueAddresses], ["Profile opt-out unique addresses", consentAudit.profileOptOutUniqueAddresses],
                ["Verified consent evidence", consentAudit.consentEvidenceVerified], ["Consent evidence not verified", consentAudit.consentEvidenceUnverified]
              ].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-[#F4F6F3] p-3"><p className="text-xs text-[#66716D]">{label}</p><strong className="mt-1 block text-xl text-[#0F3D32]">{value}</strong></div>)}</div>
              <div className="rounded-xl border border-[#C9E0D6] bg-[#E6F0EC] p-4 text-sm text-[#0F3D32]"><strong>Evidence limitation:</strong> {consentAudit.note}</div>
              <div className="overflow-x-auto rounded-lg border"><table className="w-full text-left text-sm"><thead className="bg-[#F4F6F3]"><tr>{["Audience", "Entries", "Unique", "Missing", "Within-list duplicates"].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{consentAudit.perList.map(row => <tr key={row.id} className="border-t"><td className="p-3">{row.name}</td><td className="p-3">{row.entries}</td><td className="p-3">{row.unique}</td><td className="p-3">{row.missing}</td><td className="p-3">{row.duplicateEntries}</td></tr>)}</tbody></table></div>
              <p className="text-xs text-[#66716D]">No email addresses are returned by this review. No contact records are modified or messages sent.</p>
            </div>}
          </section>}
          {tab === "Audience Health" && <section className={card}>
            <h2 className="text-xl font-bold">Audience Health Dashboard</h2>
            <p className="mt-2 text-sm text-[#66716D]">Read-only, per-list data quality and consent visibility. Lists can overlap: totals below are entry counts, not deduplicated organisation-wide people.</p>
            <label className="mt-5 block text-sm font-semibold">Client organisation<select className={`${field} mt-2`} value={audienceOrg} onChange={e => void loadAudiences(e.target.value)}><option value="">Select a client organisation</option>{contexts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <button type="button" className="mt-4 rounded-xl bg-[#0F3D32] px-5 py-3 font-semibold text-white disabled:opacity-50" disabled={!audienceOrg || !audiences.length || healthBusy || audienceBusy} onClick={() => void inspectAudienceHealth()}>{healthBusy ? "Inspecting lists…" : "Run health inspection"}</button>
            {audienceError && <p role="alert" className="mt-3 text-sm text-red-800">{audienceError}</p>}
            {healthError && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">{healthError}</p>}
            {healthChecked && <>
              <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">{[
                ["Lists inspected", healthItems.length],
                ["Entries across lists", healthItems.reduce((n, a) => n + a.total, 0)],
                ["Duplicate-flagged entries", healthItems.reduce((n, a) => n + a.duplicateEntries, 0)],
                ["Suppressed / unsubscribed entries", healthItems.reduce((n, a) => n + a.suppressedEntries, 0)],
                ["Missing-address entries", healthItems.reduce((n, a) => n + a.missingAddresses, 0)],
                ["Consent-unverified entries", healthItems.reduce((n, a) => n + a.unverifiedEntries, 0)],
                ["Verified send-eligible", 0]
              ].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-[#F4F6F3] p-4"><p className="text-xs text-[#66716D]">{label}</p><strong className="mt-1 block text-2xl text-[#0F3D32]">{value}</strong></div>)}</div>
              <div className="mt-6 overflow-x-auto rounded-xl border border-[#E5E7E4]"><table className="w-full text-left text-sm"><thead className="bg-[#F4F6F3]"><tr>{["Audience", "Entries", "Unique in list", "Duplicate flags", "Suppressed", "Unverified", "Missing email", "Action"].map(h => <th key={h} className="whitespace-nowrap p-3">{h}</th>)}</tr></thead><tbody>{healthItems.map(a => <tr key={a.id} className="border-t border-[#E5E7E4]"><td className="p-3 font-semibold">{a.name}</td><td className="p-3">{a.total}</td><td className="p-3">{a.uniqueAddresses}</td><td className="p-3">{a.duplicateEntries}</td><td className="p-3">{a.suppressedEntries}</td><td className="p-3">{a.unverifiedEntries}</td><td className="p-3">{a.missingAddresses}</td><td className="p-3"><button type="button" className="whitespace-nowrap rounded-lg bg-[#E6F0EC] px-3 py-2" onClick={() => { setTab("Audience Manager"); void inspectAudience(a.id); }}>Inspect</button></td></tr>)}</tbody></table></div>
              <p className="mt-4 rounded-xl bg-[#E6F0EC] p-4 text-sm text-[#0F3D32]">These figures describe list entries, not verified consent or unique people across the organisation. Duplicate flags count entries belonging to a repeated address, not excess duplicates. Suppression and consent classifications depend on the existing inspection endpoint. No contacts are marked eligible, exported, modified or emailed. Use Audience Comparison for pairwise overlap.</p>
            </>}
          </section>}
          {tab === "Audience Segments" && <section className={card}>
            <h2 className="text-xl font-bold">Audience Segmentation</h2>
            <p className="mt-2 text-sm text-[#66716D]">Save planning filters for one client organisation and one existing list. No contacts are copied, modified, assigned to a live campaign or sent messages.</p>
            <label className="mt-5 block text-sm font-semibold">Client organisation<select className={`${field} mt-2`} value={audienceOrg} onChange={e => void loadAudiences(e.target.value)}><option value="">Select a client organisation</option>{contexts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label className="text-sm font-semibold">Segment name<input className={`${field} mt-2`} maxLength={100} value={segmentName} onChange={e => setSegmentName(e.target.value)} placeholder="e.g. Newsletter — consent review" /></label>
              <label className="text-sm font-semibold">Source audience<select className={`${field} mt-2`} value={segmentList} onChange={e => setSegmentList(e.target.value)}><option value="">Choose a list</option>{audiences.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
              <label className="text-sm font-semibold">Inspection filter<select className={`${field} mt-2`} value={segmentStatus} onChange={e => setSegmentStatus(e.target.value)}><option value="all">All entries (not send eligible)</option><option value="unverified">Consent unverified</option><option value="suppressed">Suppressed / unsubscribed</option><option value="duplicates">Duplicate entries</option></select></label>
            </div>
            <div className="mt-4 flex flex-wrap gap-3"><button type="button" disabled={segmentBusy || !audienceOrg || !segmentList || !segmentName.trim()} onClick={() => void segmentRequest("POST", { name: segmentName.trim(), listId: segmentList, filterStatus: segmentStatus })} className="rounded-xl bg-[#0F3D32] px-5 py-3 font-semibold text-white disabled:opacity-50">Save segment definition</button><button type="button" disabled={segmentBusy || !audienceOrg} onClick={() => void segmentRequest("GET")} className="rounded-xl border px-5 py-3 disabled:opacity-50">Refresh segments</button></div>
            {segmentError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">{segmentError}</p>}
            <h3 className="mt-7 font-bold">Saved segments · {segments.length}</h3>
            <div className="mt-3 space-y-3">{segments.map(seg => <div key={seg.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><div><p className="font-semibold">{seg.name}</p><p className="text-xs text-[#66716D]">{audiences.find(a => a.id === seg.list_id)?.name || "Source list"} · {seg.filter_status} · Planning only</p></div><div className="flex gap-2"><button type="button" onClick={() => { setTab("Audience Manager"); void inspectAudience(seg.list_id); }} className="rounded-lg bg-[#E6F0EC] px-3 py-2 text-sm">Inspect source list</button><button type="button" disabled={segmentBusy} onClick={() => { if (window.confirm("Delete this saved segment definition?")) void segmentRequest("DELETE", { id: seg.id }); }} className="rounded-lg border px-3 py-2 text-sm">Delete</button></div></div>)}{!segments.length && <p className="text-sm text-[#66716D]">No saved segments for this organisation.</p>}</div>
            <p className="mt-5 rounded-xl bg-[#E6F0EC] p-4 text-sm text-[#0F3D32]">Saved filters are planning definitions, not frozen contact snapshots. The existing consent data does not establish send eligibility; all sending remains disabled.</p>
          </section>}
          {tab === "Draft Library" && <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-xl font-bold">Draft Library</h2><p className="mt-1 text-sm text-[#66716D]">Private to this browser and device. Not synced to ORBI or Supabase.</p></div>
              <button disabled={!saved.length} onClick={exportDrafts} className="rounded-xl bg-[#0F3D32] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Export JSON backup</button>
            </div>
            {!saved.length ? <p className="mt-6 text-[#66716D]">No saved drafts yet. Generate a campaign and select Save draft.</p> :
              <div className="mt-5 space-y-3">{saved.map(item => <article key={item.id} className="rounded-xl border border-[#E5E7E4] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{item.business} · {item.channel}</p><p className="text-xs text-[#66716D]">{new Date(item.createdAt).toLocaleString()} · {item.goal.slice(0, 90)}</p></div>
                  <div className="flex gap-2"><button className="rounded-lg bg-[#E6F0EC] px-3 py-2 text-sm" onClick={() => { setDraft(item.content); setForm({ business: item.business, channel: item.channel, goal: item.goal, tone: "Friendly" }); setTab("AI Campaign Creator"); }}>Open / edit</button>
                  <button className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700" onClick={() => { if (window.confirm("Delete this saved draft?")) persistDrafts(saved.filter(d => d.id !== item.id)); }}>Delete</button></div></div>
              </article>)}</div>}
          </section>}
          {tab === "Campaign Manager" && <section className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-xl font-bold">Campaign Manager</h2><p className="mt-1 text-sm text-[#66716D]">Search, filter, edit, duplicate and export your saved campaigns. No live publishing.</p></div>
              <div className="flex gap-2"><button onClick={loadCloud} disabled={cloudBusy} className="rounded-xl border px-4 py-2 text-sm">Refresh</button><button onClick={exportCloud} disabled={!cloud.length} className="rounded-xl bg-[#0F3D32] px-4 py-2 text-sm text-white disabled:opacity-40">Export backup</button></div>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-4">
              <label className="text-sm">Search<input aria-label="Search campaigns" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search campaigns…" className={`${field} mt-1`} /></label>
              <label className="text-sm">Business<select aria-label="Filter business" value={businessFilter} onChange={e => setBusinessFilter(e.target.value)} className={`${field} mt-1`}><option>All</option>{businesses.map(b => <option key={b}>{b}</option>)}</select></label>
              <label className="text-sm">Channel<select aria-label="Filter channel" value={channelFilter} onChange={e => setChannelFilter(e.target.value)} className={`${field} mt-1`}>{["All", "Email", "Social", "Meta Ads"].map(v => <option key={v}>{v}</option>)}</select></label>
              <label className="text-sm">Status<select aria-label="Filter status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={`${field} mt-1`}><option value="All">All</option><option value="draft">Draft</option><option value="in_review">In review</option><option value="approved">Approved</option></select></label>
            </div>
            <p className="mt-4 text-sm text-[#66716D]">Showing {filteredCloud.length} of {cloud.length} campaigns (up to 250 most recently updated).</p>
            <div className="mt-4 space-y-3">{filteredCloud.map(c => <article key={c.id} className="rounded-xl border border-[#E5E7E4] p-4">
              <div className="flex flex-wrap justify-between gap-4"><div className="min-w-0 flex-1"><p className="font-semibold">{c.business} · {c.channel}</p><p className="mt-1 text-sm text-[#66716D]">{c.goal}</p><p className="mt-2 text-xs text-[#66716D]">{c.status.replace("_", " ")} · Updated {new Date(c.updated_at).toLocaleString()}{c.scheduled_for ? ` · Planned ${new Date(c.scheduled_for).toLocaleString()}` : ""}</p></div>
              <div className="flex flex-wrap items-start gap-2"><button onClick={() => editCloud(c)} className="rounded-lg bg-[#E6F0EC] px-3 py-2 text-sm">Open / edit</button><button disabled={cloudBusy} onClick={() => duplicateCloud(c)} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50">Duplicate</button><button disabled={cloudBusy} onClick={() => deleteCloud(c.id)} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 disabled:opacity-50">Delete</button></div></div>
            </article>)}{!filteredCloud.length && <p className="text-[#66716D]">No matching campaigns. Try changing the filters or create a new draft.</p>}</div>
          </section>}
          {tab === "Campaign Calendar" && <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Campaign Calendar</h2><p className="mt-1 text-sm text-[#66716D]">Planning dates only. These do not schedule publishing or emails.</p></div><div className="flex gap-2"><input aria-label="Calendar month" type="month" value={month} onChange={e => setMonth(e.target.value)} className={field}/><button onClick={loadCloud} className="rounded-xl border px-4 py-2 text-sm">Refresh</button></div></div>
            <div className="mt-5 space-y-3">{cloud.filter(c => c.scheduled_for?.slice(0, 7) === month).sort((a,b) => (a.scheduled_for || "").localeCompare(b.scheduled_for || "")).map(c => <article key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><div><p className="text-sm font-semibold text-[#0F3D32]">{new Date(c.scheduled_for!).toLocaleString()}</p><p className="font-semibold">{c.business} · {c.channel}</p><p className="text-sm text-[#66716D]">{c.goal.slice(0, 110)} · {c.status.replace("_", " ")}</p></div><button onClick={() => editCloud(c)} className="rounded-lg border px-3 py-2 text-sm">Open</button></article>)}{!cloud.some(c => c.scheduled_for?.slice(0, 7) === month) && <p className="text-[#66716D]">No campaigns planned for this month.</p>}</div>
          </section>}
          {tab === "Review Queue" && <section className={card}>
            <h2 className="text-xl font-bold">Review Queue</h2><p className="mt-1 text-sm text-[#66716D]">Personal draft review statuses. Approval here does not authorise live publishing or replace ORBI's existing approval gate.</p>
            <div className="mt-5 space-y-3">{cloud.map(c => <article key={c.id} className="rounded-xl border p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{c.business} · {c.channel}</p><p className="text-sm text-[#66716D]">{c.goal.slice(0, 110)}</p><p className="mt-1 text-xs uppercase tracking-wide text-[#0F3D32]">{c.status.replace("_", " ")}</p></div><div className="flex flex-wrap gap-2"><button onClick={() => editCloud(c)} className="rounded-lg border px-3 py-2 text-sm">Edit</button>{c.status === "draft" && <button disabled={cloudBusy} onClick={() => changeStatus(c.id, "in_review")} className="rounded-lg bg-[#E6F0EC] px-3 py-2 text-sm">Request review</button>}{c.status === "in_review" && <button disabled={cloudBusy} onClick={() => changeStatus(c.id, "approved")} className="rounded-lg bg-[#0F3D32] px-3 py-2 text-sm text-white">Mark reviewed</button>}{c.status !== "draft" && <button disabled={cloudBusy} onClick={() => changeStatus(c.id, "draft")} className="rounded-lg border px-3 py-2 text-sm">Return to draft</button>}<button disabled={cloudBusy} onClick={() => deleteCloud(c.id)} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700">Delete</button></div></div></article>)}{!cloud.length && <p className="text-[#66716D]">No Supabase campaigns yet. Save one from the campaign creator.</p>}</div>
          </section>}
          {!["Overview", "AI Campaign Creator", "Creative Studio", "Draft Library", "Campaign Calendar", "Review Queue", "Campaign Manager", "Email Marketing", "Audience Manager", "Audience Segments", "Audience Comparison", "Audience Health", "Consent Review"].includes(tab) && <section className={card}><h2 className="text-xl font-bold">{tab}</h2><p className="mt-3 text-[#66716D]">This integration is not connected to the internal engine yet. Use the existing ORBI module for live operations. This page does not send emails, publish posts or spend advertising budget.</p><button onClick={() => { setForm({ ...form, channel: tab === "Meta Ads" ? "Meta Ads" : tab === "Email Marketing" ? "Email" : "Social" }); setTab("AI Campaign Creator"); }} className="mt-5 rounded-xl bg-[#0F3D32] px-5 py-3 font-semibold text-white">Create a draft for this channel →</button></section>}
        </>}
        {notice && <p role="status" className="mt-5 rounded-xl bg-[#E6F0EC] p-3 text-sm text-[#0F3D32]">{notice}</p>}
        <p className="mt-8 text-xs text-[#66716D]">ORBI AI Marketing Engine · Unlisted route · Live publishing disabled</p>
      </div>
    </main>
  );
}
