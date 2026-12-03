"use client";

import { useEffect, useRef, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

export default function MarketingV15() {
  const [business, setBusiness] = useState("Moray Training Club");
  const [goal, setGoal] = useState("");
  const [budget, setBudget] = useState("10");
  const [mode, setMode] = useState("assistant");
  const [social, setSocial] = useState(true);
  const [ads, setAds] = useState(true);
  const [email, setEmail] = useState(true);
  const [message, setMessage] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  type CalendarItem = {
    id: string;
    date: string;
    channel: string;
    activity: string;
    status: string;
  };

  const [calendar, setCalendar] = useState<CalendarItem[]>([]);
  const [calendarLoaded, setCalendarLoaded] = useState(false);

  const [calendarView, setCalendarView] = useState<
    "list" | "weekly"
  >("list");

  const marketingChannels = [
    "Social Media",
    "Meta Ads",
    "Email Marketing"
  ];

  function addCalendarActivity() {
    const today = new Date().toLocaleDateString("en-CA");

    const newItem: CalendarItem = {
      id: crypto.randomUUID(),
      date: today,
      channel: "Social Media",
      activity: "New marketing activity",
      status: "Draft"
    };

    setCalendar(previous => [...previous, newItem]);
    setChannelFilter("All Channels");
    setStatusFilter("All Statuses");
    setCalendarSearch("");
    setCloudMessage("New draft activity added.");
  }

  function updateCalendarChannel(id: string, channel: string) {
    if (!marketingChannels.includes(channel)) return;

    setCalendar(previous =>
      previous.map(item =>
        item.id === id ? { ...item, channel } : item
      )
    );
  }

  function exportCalendarCSV() {
    if (!calendar.length) {
      window.alert("Add activities before exporting.");
      return;
    }

    const escapeCSV = (value: string) =>
      '"' + value.replace(/"/g, '""') + '"';

    const rows = [
      ["Date", "Channel", "Status", "Activity"],
      ...[...calendar]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(item => [
          item.date,
          item.channel,
          item.status || "Draft",
          item.activity
        ])
    ];

    const csv = rows
      .map(row => row.map(escapeCSV).join(","))
      .join("\\r\\n");

    const blob = new Blob(
      ["\\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "orbi-marketing-calendar-v30.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function getWeekStart(date: string) {
    const parsed = new Date(date + "T12:00:00Z");

    if (Number.isNaN(parsed.getTime())) return "Invalid date";

    const weekday = parsed.getUTCDay();
    const mondayOffset = (weekday + 6) % 7;

    parsed.setUTCDate(parsed.getUTCDate() - mondayOffset);

    return parsed.toISOString().slice(0, 10);
  }

  const [channelFilter, setChannelFilter] = useState("All Channels");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [calendarSearch, setCalendarSearch] = useState("");

  const calendarStatuses = ["Draft", "Ready", "Completed"];

  const calendarCounts = {
    total: calendar.length,
    draft: calendar.filter(item => item.status === "Draft").length,
    ready: calendar.filter(item => item.status === "Ready").length,
    completed: calendar.filter(item => item.status === "Completed").length
  };

  const filteredCalendar = calendar
    .filter(item =>
      channelFilter === "All Channels" ||
      item.channel === channelFilter
    )
    .filter(item =>
      statusFilter === "All Statuses" ||
      (calendarStatuses.includes(item.status) ? item.status : "Draft") === statusFilter
    )
    .filter(item => {
      const query = calendarSearch.trim().toLowerCase();
      return !query ||
        item.activity.toLowerCase().includes(query) ||
        item.channel.toLowerCase().includes(query) ||
        item.date.includes(query);
    })
    .sort((a, b) => a.date.localeCompare(b.date));


  type MarketingCampaign = {
    id: string;
    name: string;
    goal: string;
    budget: number;
  };

  type ActivityPlanning = {
    campaignId: string;
    priority: "High" | "Medium" | "Low";
  };

  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [activityPlanning, setActivityPlanning] =
    useState<Record<string, ActivityPlanning>>({});
  const [campaignName, setCampaignName] = useState("");
  const [campaignGoal, setCampaignGoal] = useState("");
  const [campaignBudget, setCampaignBudget] = useState("0");
  const [campaignFilter, setCampaignFilter] = useState("All Campaigns");
  const [campaignsLoaded, setCampaignsLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(
        "orbi-ai-marketing-v30-campaigns"
      );

      if (stored) {
        const parsed = JSON.parse(stored);

        if (Array.isArray(parsed)) {
          setCampaigns(
            parsed.filter(
              item =>
                item &&
                typeof item.id === "string" &&
                typeof item.name === "string" &&
                typeof item.goal === "string" &&
                typeof item.budget === "number" &&
                Number.isFinite(item.budget) &&
                item.budget >= 0
            )
          );
        }
      }

      const planning = localStorage.getItem(
        "orbi-ai-marketing-v30-activity-planning"
      );

      if (planning) {
        const parsed = JSON.parse(planning);

        if (
          parsed &&
          typeof parsed === "object" &&
          !Array.isArray(parsed)
        ) {
          const safe: Record<string, ActivityPlanning> = {};

          for (const [id, value] of Object.entries(parsed)) {
            if (
              value &&
              typeof value === "object" &&
              "campaignId" in value &&
              "priority" in value &&
              typeof value.campaignId === "string" &&
              ["High", "Medium", "Low"].includes(
                String(value.priority)
              )
            ) {
              safe[id] = {
                campaignId: value.campaignId,
                priority: value.priority as ActivityPlanning["priority"]
              };
            }
          }

          setActivityPlanning(safe);
        }
      }
    } catch (error) {
      console.error("Could not restore V22 campaigns", error);
    } finally {
      setCampaignsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!campaignsLoaded) return;

    try {
      localStorage.setItem(
        "orbi-ai-marketing-v30-campaigns",
        JSON.stringify(campaigns)
      );
    } catch (error) {
      console.error("Could not save V22 campaigns", error);
    }
  }, [campaigns, campaignsLoaded]);

  useEffect(() => {
    if (!campaignsLoaded) return;

    try {
      localStorage.setItem(
        "orbi-ai-marketing-v30-activity-planning",
        JSON.stringify(activityPlanning)
      );
    } catch (error) {
      console.error("Could not save V22 activity planning", error);
    }
  }, [activityPlanning, campaignsLoaded]);

  function addCampaign() {
    const name = campaignName.trim();
    const goal = campaignGoal.trim();
    const budget = Number(campaignBudget);

    if (!name) {
      window.alert("Enter a campaign name.");
      return;
    }

    if (
      !Number.isFinite(budget) ||
      budget < 0
    ) {
      window.alert("Enter a valid campaign budget.");
      return;
    }

    setCampaigns(previous => [
      ...previous,
      {
        id: crypto.randomUUID(),
        name,
        goal,
        budget
      }
    ]);

    setCampaignName("");
    setCampaignGoal("");
    setCampaignBudget("0");
  }

  function assignCampaign(id: string, campaignId: string) {
    if (
      campaignId &&
      !campaigns.some(campaign => campaign.id === campaignId)
    ) return;

    setActivityPlanning(previous => ({
      ...previous,
      [id]: {
        campaignId,
        priority: previous[id]?.priority || "Medium"
      }
    }));
  }

  function updatePriority(
    id: string,
    priority: ActivityPlanning["priority"]
  ) {
    setActivityPlanning(previous => ({
      ...previous,
      [id]: {
        campaignId: previous[id]?.campaignId || "",
        priority
      }
    }));
  }

  const campaignBudgetTotal = campaigns.reduce(
    (total, campaign) => total + campaign.budget,
    0
  );

  const campaignFilteredCalendar = filteredCalendar.filter(item => {
    if (campaignFilter === "All Campaigns") return true;

    const assigned = activityPlanning[item.id]?.campaignId || "";

    return campaignFilter === "Unassigned"
      ? !assigned
      : assigned === campaignFilter;
  });

  const campaignWeeklyCalendar = campaignFilteredCalendar.reduce<
    Record<string, CalendarItem[]>
  >((weeks, item) => {
    const week = getWeekStart(item.date);

    if (!weeks[week]) weeks[week] = [];
    weeks[week].push(item);

    return weeks;
  }, {});

  function campaignNameForActivity(id: string) {
    const campaignId = activityPlanning[id]?.campaignId;

    return campaigns.find(campaign => campaign.id === campaignId)?.name
      || "Unassigned";
  }

  const completedPercent = calendar.length
    ? Math.round(
        (calendarCounts.completed / calendar.length) * 100
      )
    : 0;

  function updateCalendarStatus(id: string, status: string) {
    if (!calendarStatuses.includes(status)) return;

    setCalendar(previous =>
      previous.map(item =>
        item.id === id ? { ...item, status } : item
      )
    );
  }

  function duplicateCalendarActivity(item: CalendarItem) {
    const nextDate = new Date(item.date + "T12:00:00Z");

    if (Number.isNaN(nextDate.getTime())) {
      window.alert("Choose a valid date before duplicating.");
      return;
    }

    nextDate.setUTCDate(nextDate.getUTCDate() + 1);

    const duplicate: CalendarItem = {
      ...item,
      id: crypto.randomUUID(),
      date: nextDate.toISOString().slice(0, 10),
      status: "Draft"
    };

    setCalendar(previous => [...previous, duplicate]);
    setCloudMessage("Activity duplicated for the following day.");
  }

  function deleteCalendarActivity(item: CalendarItem) {
    if (!window.confirm(
      "Remove this activity from V22? Existing cloud records are not deleted."
    )) return;

    setCalendar(previous =>
      previous.filter(entry => entry.id !== item.id)
    );

    setCloudMessage(
      "Activity removed locally. Existing cloud records were not deleted."
    );
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem("orbi-ai-marketing-v30-calendar");

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setCalendar(
            parsed.filter(item =>
              item &&
              typeof item.id === "string" &&
              typeof item.date === "string" &&
              typeof item.channel === "string" &&
              typeof item.activity === "string"
            )
          );
        }
      }
    } catch (error) {
      console.error("Could not restore marketing calendar", error);
    } finally {
      setCalendarLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!calendarLoaded) return;

    try {
      localStorage.setItem(
        "orbi-ai-marketing-v30-calendar",
        JSON.stringify(calendar)
      );
    } catch (error) {
      console.error("Could not save marketing calendar", error);
    }
  }, [calendar, calendarLoaded]);

  const [autoSaveEnabled, setAutoSaveEnabled] = useState(false);
  const autoSaveBaseline = useRef<Record<string, string>>({});
  const autoSaveRunning = useRef(false);
  const autoSaveRevision = useRef(0);
  const autoSaveEnabledRef = useRef(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState(
    "Automatic cloud saving is off."
  );

  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudMessage, setCloudMessage] = useState("");

  function calendarEntrySignature(item: CalendarItem) {
    return JSON.stringify({
      date: item.date,
      channel: item.channel,
      activity: item.activity
    });
  }

  function validAutoSaveEntry(item: CalendarItem) {
    if (!item.id || item.id.length > 100) return false;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date)) return false;

    const date = new Date(item.date + "T00:00:00Z");

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== item.date
    ) return false;

    if (
      !["Social Media", "Meta Ads", "Email Marketing"].includes(item.channel)
    ) return false;

    return Boolean(item.activity.trim()) && item.activity.length <= 20000;
  }

  const latestCalendar = useRef(calendar);
  latestCalendar.current = calendar;

  const [autoSaveCycle, setAutoSaveCycle] = useState(0);

  useEffect(() => {
    if (!calendarLoaded || !autoSaveEnabled || calendar.length === 0) {
      return;
    }

    const pending = calendar.filter(
      item =>
        autoSaveBaseline.current[item.id] !== calendarEntrySignature(item)
    );

    if (!pending.length) return;

    if (autoSaveRunning.current) {
      setAutoSaveStatus("Changes queued while cloud save finishes...");
      return;
    }

    setAutoSaveStatus("Unsaved changes — waiting to save...");

    const timer = window.setTimeout(async () => {
      if (autoSaveRunning.current || !autoSaveEnabledRef.current) return;

      const invalid = pending.find(item => !validAutoSaveEntry(item));

      if (invalid) {
        setAutoSaveStatus(
          "Auto-save paused: check changed activities for valid dates and non-empty text."
        );
        return;
      }

      autoSaveRunning.current = true;
      const revision = autoSaveRevision.current;
      let failed = false;

      setAutoSaveStatus("Saving changes to cloud...");

      try {
        for (const item of pending) {
          if (
            !autoSaveEnabledRef.current ||
            revision !== autoSaveRevision.current
          ) break;

          await calendarCloudRequest("POST", {
            entry_key: item.id,
            activity_date: item.date,
            channel: item.channel,
            activity: item.activity,
            status: "Draft"
          });

          autoSaveBaseline.current[item.id] =
            calendarEntrySignature(item);
        }
      } catch (error) {
        failed = true;
        setAutoSaveStatus(
          error instanceof Error
            ? `Auto-save failed: ${error.message}`
            : "Auto-save failed."
        );
      } finally {
        autoSaveRunning.current = false;

        if (
          autoSaveEnabledRef.current &&
          revision === autoSaveRevision.current
        ) {
          const remaining = latestCalendar.current.filter(
            item =>
              autoSaveBaseline.current[item.id] !==
              calendarEntrySignature(item)
          );

          if (!remaining.length && !failed) {
            setAutoSaveStatus("Saved to Cloud ✓");
          } else if (!failed) {
            setAutoSaveStatus("Newer changes queued for cloud saving...");
            setAutoSaveCycle(previous => previous + 1);
          }
        }
      }
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [
    calendar,
    calendarLoaded,
    autoSaveEnabled,
    cloudBusy,
    autoSaveCycle
  ]);

  async function calendarCloudRequest(
    method: "GET" | "POST",
    body?: Record<string, unknown>
  ) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !anon) {
      throw new Error("Supabase is not configured.");
    }

    const supabase = createBrowserClient(url, anon);

    const {
      data: { session },
      error: sessionError
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Please sign in before using cloud storage.");
    }

    const response = await fetch("/api/internal/ai-marketing/calendar", {
      method,
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        ...(body ? { "Content-Type": "application/json" } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store"
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Cloud request failed.");
    }

    return result;
  }

  async function saveCalendarToCloud() {
    if (autoSaveRunning.current || cloudBusy) {
      setCloudMessage(
        "A cloud operation is already running. Please wait."
      );
      return;
    }

    if (!calendar.length) {
      setCloudMessage("Generate a calendar before saving.");
      return;
    }

    setCloudBusy(true);
    setCloudMessage("Saving calendar drafts to Supabase...");

    try {
      for (const item of calendar) {
        await calendarCloudRequest("POST", {
          entry_key: item.id,
          activity_date: item.date,
          channel: item.channel,
          activity: item.activity,
          status: "Draft"
        });
      }

      setCloudMessage(
        `Saved ${calendar.length} calendar drafts to Supabase.`
      );
    } catch (error) {
      setCloudMessage(
        error instanceof Error
          ? `Cloud save failed: ${error.message}`
          : "Cloud save failed."
      );
    } finally {
      setCloudBusy(false);
    }
  }

  async function loadCalendarFromCloud() {
    if (
      calendar.length > 0 &&
      !window.confirm(
        "Replace the calendar currently displayed with cloud drafts? " +
        "Unsaved local changes may be lost."
      )
    ) {
      return;
    }

    setCloudBusy(true);
    setCloudMessage("Loading calendar drafts from Supabase...");

    try {
      const result = await calendarCloudRequest("GET");

      if (!Array.isArray(result.entries)) {
        throw new Error("Unexpected calendar response.");
      }

      const localStatuses = new Map(
        latestCalendar.current.map(item => [
          item.id,
          item.status
        ])
      );

      const items: CalendarItem[] = result.entries.map(
        (entry: {
          entry_key: string;
          activity_date: string;
          channel: string;
          activity: string;
          status: string;
        }) => ({
          id: entry.entry_key,
          date: entry.activity_date,
          channel: entry.channel,
          activity: entry.activity,
          status: localStatuses.get(entry.entry_key) || entry.status
        })
      );

      if (items.length === 0) {
        setCloudMessage(
          "No cloud drafts found. Your local calendar has been preserved."
        );
        return;
      }

      // Prevent pending automatic saves from overwriting loaded drafts.
      autoSaveRevision.current += 1;

      // Loaded cloud drafts become the new automatic-save baseline.
      autoSaveBaseline.current = Object.fromEntries(
        items.map(item => [
          item.id,
          calendarEntrySignature(item)
        ])
      );

      setCalendar(items);
      setAutoSaveStatus(
        autoSaveEnabled
          ? "Cloud drafts loaded. Future edits will save automatically."
          : "Automatic cloud saving is off."
      );
      setCloudMessage(
        `Loaded ${items.length} calendar drafts from Supabase.`
      );
    } catch (error) {
      setCloudMessage(
        error instanceof Error
          ? `Cloud load failed: ${error.message}`
          : "Cloud load failed."
      );
    } finally {
      setCloudBusy(false);
    }
  }

  const [calendarBusy, setCalendarBusy] = useState<string | null>(null);
  const [calendarError, setCalendarError] = useState<Record<string, string>>({});

  async function generateCalendarContent(item: CalendarItem) {
    if (!business.trim() || !goal.trim()) {
      setCalendarError(previous => ({
        ...previous,
        [item.id]: "Enter a business and marketing goal first."
      }));
      return;
    }

    const dailyBudget = Number(budget);
    if (!Number.isFinite(dailyBudget) || dailyBudget < 0) {
      setCalendarError(previous => ({
        ...previous,
        [item.id]: "Enter a valid daily advertising budget."
      }));
      return;
    }

    setCalendarBusy(item.id);
    setCalendarError(previous => ({ ...previous, [item.id]: "" }));

    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!url || !anon) {
        throw new Error("Supabase is not configured.");
      }

      const supabase = createBrowserClient(url, anon);
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Please sign in to ORBI first.");
      }

      const channel =
        item.channel === "Social Media"
          ? "Social"
          : item.channel === "Meta Ads"
          ? "Meta Ads"
          : "Email";

      const instructions =
        channel === "Social"
          ? "Write a complete, original Instagram/Facebook post with caption, relevant hashtags and a clear call to action."
          : channel === "Meta Ads"
          ? "Write a practical Meta advertising draft with primary text, headline, audience suggestion and a plan that stays within the stated daily budget. Do not claim actual performance data."
          : "Write a complete promotional email draft with subject, preview text, body and call to action. Assume recipients must have appropriate marketing permission.";

      const response = await fetch(
        "/api/internal/ai-marketing/generate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`
          },
          body: JSON.stringify({
            business: business.trim(),
            channel,
            tone: "Professional, engaging and persuasive",
            goal: [
              goal.trim(),
              "Planned date: " + item.date,
              "Calendar activity: " + item.activity,
              "Maximum daily advertising budget: £" + dailyBudget,
              instructions,
              "Create draft content only. Do not publish, send or spend money."
            ].join("\n")
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI generation failed.");
      }

      const generated = String(data.draft || "").trim();

      if (!generated) {
        throw new Error("ORBI returned an empty draft.");
      }

      setCalendar(previous =>
        previous.map(entry =>
          entry.id === item.id
            ? { ...entry, activity: generated, status: "Draft" }
            : entry
        )
      );
    } catch (error) {
      setCalendarError(previous => ({
        ...previous,
        [item.id]:
          error instanceof Error
            ? error.message
            : "Could not generate calendar content."
      }));
    } finally {
      setCalendarBusy(null);
    }
  }

  function createCalendar() {
    const items: CalendarItem[] = [];
    const start = new Date();

    for (let day = 0; day < 30; day++) {
      const date = new Date(start);
      date.setDate(start.getDate() + day);

      const formatted = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
      ].join("-");

      if (social && [0, 2, 4, 6].includes(day % 7)) {
        items.push({
          id: `social-${day}`,
          date: formatted,
          channel: "Social Media",
          activity: "Prepare and review Instagram/Facebook post",
          status: "Draft"
        });
      }

      if (ads && [0, 7, 14, 21, 28].includes(day)) {
        items.push({
          id: `ads-${day}`,
          date: formatted,
          channel: "Meta Ads",
          activity: day === 0
            ? `Prepare advertising campaign — maximum £${budget}/day`
            : "Review advertising performance and proposed improvements",
          status: "Draft"
        });
      }

      if (email && [3, 10, 17, 24].includes(day)) {
        items.push({
          id: `email-${day}`,
          date: formatted,
          channel: "Email Marketing",
          activity: "Prepare promotional email for review",
          status: "Draft"
        });
      }
    }

    setCalendar(items);
  }



  type OrbiStrategy = { id: string; name: string; audience: string; objective: string; tone: string; notes: string; createdAt: string };
  type OrbiContent = { id: string; title: string; channel: string; body: string; campaignId: string; activityId: string; createdAt: string };
  type OrbiWorkflow = { id: string; campaignId: string; milestone: string; dueDate: string; completed: boolean };
  const [orbiStrategies, setOrbiStrategies] = useState<OrbiStrategy[]>([]);
  const [orbiContent, setOrbiContent] = useState<OrbiContent[]>([]);
  const [orbiWorkflows, setOrbiWorkflows] = useState<OrbiWorkflow[]>([]);
  const [orbiWorkspaceLoaded, setOrbiWorkspaceLoaded] = useState(false);
  const [orbiAudience, setOrbiAudience] = useState("");
  const [orbiTone, setOrbiTone] = useState("Professional and friendly");
  const [orbiNotes, setOrbiNotes] = useState("");
  const [orbiDraftTitle, setOrbiDraftTitle] = useState("");
  const [orbiDraftBody, setOrbiDraftBody] = useState("");
  const [orbiDraftChannel, setOrbiDraftChannel] = useState("Social Media");
  const [orbiDraftCampaign, setOrbiDraftCampaign] = useState("");
  const [orbiMilestone, setOrbiMilestone] = useState("");
  const [orbiDueDate, setOrbiDueDate] = useState("");
  const [orbiMilestoneCampaign, setOrbiMilestoneCampaign] = useState("");
  const [orbiWorkspaceMessage, setOrbiWorkspaceMessage] = useState("");
  const [orbiCloudBusy, setOrbiCloudBusy] = useState(false);
  const [orbiTab, setOrbiTab] = useState<"overview" | "strategy" | "content" | "workflow">("overview");

  useEffect(() => {
    try {
      const get = (name: string) => {
        const raw = localStorage.getItem("orbi-ai-marketing-v30-" + name);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      };
      setOrbiStrategies(get("strategies").filter((v: unknown) => !!v && typeof v === "object" && "id" in v && "name" in v) as OrbiStrategy[]);
      setOrbiContent(get("content").filter((v: unknown) => !!v && typeof v === "object" && "id" in v && "body" in v) as OrbiContent[]);
      setOrbiWorkflows(get("workflow").filter((v: unknown) => !!v && typeof v === "object" && "id" in v && "milestone" in v) as OrbiWorkflow[]);
    } catch { setOrbiWorkspaceMessage("Some saved workspace data could not be loaded."); }
    setOrbiWorkspaceLoaded(true);
  }, []);
  useEffect(() => { if (orbiWorkspaceLoaded) localStorage.setItem("orbi-ai-marketing-v30-strategies", JSON.stringify(orbiStrategies)); }, [orbiStrategies, orbiWorkspaceLoaded]);
  useEffect(() => { if (orbiWorkspaceLoaded) localStorage.setItem("orbi-ai-marketing-v30-content", JSON.stringify(orbiContent)); }, [orbiContent, orbiWorkspaceLoaded]);
  useEffect(() => { if (orbiWorkspaceLoaded) localStorage.setItem("orbi-ai-marketing-v30-workflow", JSON.stringify(orbiWorkflows)); }, [orbiWorkflows, orbiWorkspaceLoaded]);

  function orbiSaveStrategy() {
    if (!business.trim() || !goal.trim()) { setOrbiWorkspaceMessage("Enter a business name and marketing goal above first."); return; }
    setOrbiStrategies(previous => [{ id: crypto.randomUUID(), name: business.trim().slice(0, 100), audience: orbiAudience.trim().slice(0, 500), objective: goal.trim().slice(0, 1200), tone: orbiTone.trim().slice(0, 100), notes: orbiNotes.trim().slice(0, 2000), createdAt: new Date().toISOString() }, ...previous]);
    setOrbiWorkspaceMessage("Strategy brief saved locally. Use the existing AI generator above to produce channel drafts.");
  }
  function orbiSaveDraft() {
    if (!orbiDraftTitle.trim() || !orbiDraftBody.trim()) { setOrbiWorkspaceMessage("Enter a title and draft content."); return; }
    setOrbiContent(previous => [{ id: crypto.randomUUID(), title: orbiDraftTitle.trim().slice(0, 160), body: orbiDraftBody.trim().slice(0, 10000), channel: orbiDraftChannel, campaignId: orbiDraftCampaign, activityId: "", createdAt: new Date().toISOString() }, ...previous]);
    setOrbiDraftTitle(""); setOrbiDraftBody(""); setOrbiWorkspaceMessage("Content draft saved locally. Nothing was published or sent.");
  }
  function orbiAddMilestone() {
    if (!orbiMilestone.trim()) { setOrbiWorkspaceMessage("Enter a milestone."); return; }
    setOrbiWorkflows(previous => [{ id: crypto.randomUUID(), campaignId: orbiMilestoneCampaign, milestone: orbiMilestone.trim().slice(0, 300), dueDate: orbiDueDate, completed: false }, ...previous]);
    setOrbiMilestone(""); setOrbiWorkspaceMessage("Milestone added.");
  }
  function orbiExportWorkspace() {
    const payload = { exportedAt: new Date().toISOString(), version: 30, calendar, campaigns, activityPlanning, strategies: orbiStrategies, content: orbiContent, workflow: orbiWorkflows };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = "orbi-marketing-v30-backup.json"; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function orbiWorkspaceCloud(action: "GET" | "POST") {
    if (orbiCloudBusy) return;
    if (action === "GET" && !window.confirm("Replace the V30 strategy, content and workflow data in this browser with your cloud copy?")) return;
    setOrbiCloudBusy(true); setOrbiWorkspaceMessage("Contacting cloud workspace...");
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !anon) throw new Error("Supabase is not configured.");
      const supabase = createBrowserClient(url, anon);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Sign in to use cloud storage.");
      const response = await fetch("/api/internal/ai-marketing/workspace", { method: action, headers: { Authorization: `Bearer ${session.access_token}`, ...(action === "POST" ? { "Content-Type": "application/json" } : {}) }, ...(action === "POST" ? { body: JSON.stringify({ strategies: orbiStrategies, content: orbiContent, workflow: orbiWorkflows }) } : {}), cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Cloud operation failed. Apply the workspace migration first.");
      if (action === "GET") {
        if (!result.data) throw new Error("No cloud workspace found. Local data was preserved.");
        if (!Array.isArray(result.data.strategies) || !Array.isArray(result.data.content) || !Array.isArray(result.data.workflow)) throw new Error("Cloud data is incomplete. Local data was preserved.");
        setOrbiStrategies(result.data.strategies); setOrbiContent(result.data.content); setOrbiWorkflows(result.data.workflow);
      }
      setOrbiWorkspaceMessage(action === "POST" ? "Workspace saved to cloud." : "Workspace loaded from cloud.");
    } catch (error) { setOrbiWorkspaceMessage(error instanceof Error ? error.message : "Cloud operation failed."); }
    finally { setOrbiCloudBusy(false); }
  }

  const card = "rounded-2xl border border-gray-200 bg-white p-6 shadow-sm";
  const input = "w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-emerald-700";


  async function preparePlan() {
    if (!goal.trim()) {
      setMessage("Tell ORBI what you want to achieve first.");
      return;
    }

    if (!business.trim()) {
      setMessage("Enter your business name first.");
      return;
    }

    const channels: string[] = [
      ...(social ? ["Social Media"] : []),
      ...(ads ? ["Paid Advertising"] : []),
      ...(email ? ["Email Marketing"] : [])
    ];

    if (!channels.length) {
      setMessage("Choose at least one marketing channel.");
      return;
    }

    setLoading(true);
    setDrafts({});
    setMessage("ORBI is preparing your marketing strategy...");

    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!url || !anon) {
        throw new Error("Supabase is not configured.");
      }

      const supabase = createBrowserClient(url, anon);

      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Please sign in to ORBI first.");
      }

      const results = [];

      for (const selectedChannel of channels) {
        const channel =
          selectedChannel === "Social Media"
            ? "Social"
            : selectedChannel === "Paid Advertising"
            ? "Meta Ads"
            : "Email";

        const response = await fetch(
          "/api/internal/ai-marketing/generate",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`
            },
            body: JSON.stringify({
              business,
              channel,
              tone: "Professional, engaging and persuasive",
              goal:
                goal +
                "\\nDaily advertising budget limit: £" +
                budget +
                ".\\nOperating mode: " +
                mode +
                ".\\nCreate a practical marketing draft for this channel."
            })
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "AI generation failed.");
        }

        const generatedDraft = String(data.draft || "");
        setDrafts(previous => ({
          ...previous,
          [selectedChannel]: generatedDraft
        }));

        results.push(selectedChannel + " draft generated.");
      }

      setMessage(
        "ORBI AI MARKETING STRATEGY\\n\\n" +
        "Business: " + business + "\\n" +
        "Goal: " + goal + "\\n" +
        "Daily advertising budget: £" + budget + "\\n" +
        "Mode: " + mode + "\\n\\n" +
        results.join("\\n\\n") +
        "\\n\\nDRAFT ONLY — Nothing has been published, emailed or charged."
      );

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong generating your marketing plan."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f0f4f1] px-4 py-8 text-slate-900 sm:px-8 lg:px-12">
      <div className="mx-auto mb-8 max-w-7xl overflow-hidden rounded-[32px] border border-white/10 bg-[#102b26] text-white shadow-2xl shadow-emerald-950/15">
        <div className="relative overflow-hidden px-6 py-7 sm:px-10 sm:py-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-40 h-[420px] w-[420px] rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400 text-xl font-black text-[#102b26]">O</div><div><div className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">ORBI OS / MARKETING</div><div className="text-sm text-white/60">AI Marketing Assistant · V30 Workspace</div></div></div>
            <span className="rounded-full border border-emerald-300/30 bg-emerald-300/10 px-4 py-2 text-xs font-semibold text-emerald-200">● Draft-only environment</span>
          </div>
          <div className="relative mt-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div><div className="mb-3 inline-flex rounded-full border border-white/15 px-3 py-1 text-xs text-emerald-200">Your marketing command centre</div><h2 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Plan smarter.<br/><span className="text-emerald-300">Create with confidence.</span></h2><p className="mt-4 max-w-xl text-sm leading-7 text-white/65 sm:text-base">One workspace for strategy, campaigns, content, calendars and planning insights. Your business stays in control of every draft.</p></div>
            <div className="grid grid-cols-2 gap-3">
              {[
                {label:"Campaigns",value:campaigns.length,sub:"In your workspace"},
                {label:"Activities",value:calendar.length,sub:"Across channels"},
                {label:"Completed",value:`${completedPercent}%`,sub:"Planning progress"},
                {label:"Planned budget",value:`£${campaignBudgetTotal.toFixed(0)}`,sub:"Not actual spend"},
              ].map(metric=><div key={metric.label} className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm"><div className="text-xs text-white/60">{metric.label}</div><div className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">{metric.value}</div><div className="mt-1 text-[11px] text-emerald-200/75">{metric.sub}</div></div>)}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-white/10 bg-black/10 px-6 py-4 sm:px-10">
          {[{name:"Overview",href:"#orbi-overview"},{name:"AI Generator",href:"#orbi-generator"},{name:"Campaigns",href:"#orbi-campaigns"},{name:"Analytics",href:"#orbi-analytics"},{name:"Strategy & Studio",href:"#orbi-workspace"}].map(item=><a key={item.name} href={item.href} className="rounded-xl px-4 py-2 text-sm font-medium text-white/75 transition hover:bg-white/10 hover:text-white">{item.name} ↗</a>)}
        </div>
      </div>
      <div id="orbi-overview" className="mx-auto mb-6 grid max-w-7xl gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm"><div className="text-xs font-bold uppercase tracking-widest text-emerald-700">01 / Strategise</div><h3 className="mt-3 text-xl font-semibold">Make a clear plan</h3><p className="mt-2 text-sm leading-6 text-slate-500">Capture your audience, goal and tone. Build a reusable strategy brief and keep campaign priorities in view.</p></div>
        <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm"><div className="text-xs font-bold uppercase tracking-widest text-emerald-700">02 / Create</div><h3 className="mt-3 text-xl font-semibold">Develop content</h3><p className="mt-2 text-sm leading-6 text-slate-500">Generate AI-assisted channel drafts, refine the wording and keep your best ideas in a content library.</p></div>
        <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm"><div className="text-xs font-bold uppercase tracking-widest text-emerald-700">03 / Organise</div><h3 className="mt-3 text-xl font-semibold">Track the work</h3><p className="mt-2 text-sm leading-6 text-slate-500">Assign campaigns, schedule activities, manage milestones and see planning progress at a glance.</p></div>
      </div>

      <div className="mx-auto max-w-5xl space-y-6">

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-emerald-900">
              ORBI / AI MARKETING
            </p>
            <h1 className="mt-2 text-3xl font-semibold">
              Your AI Marketing Assistant
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              One assistant. Every marketing channel. One simple workspace.
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-4 py-2 text-xs font-semibold text-emerald-900">
            V30 Marketing Workspace · Drafts only
          </span>
        </header>

        <section className={card}>
          <h2 className="text-xl font-semibold">
            What would you like ORBI to achieve?
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Describe your marketing goal in plain English.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium">Business</label>
              <input
                className={input}
                value={business}
                onChange={(e) => setBusiness(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Your marketing goal
              </label>
              <textarea
                className={input}
                rows={5}
                placeholder="Example: Get more beginner HYROX bookings. Post on Instagram and Facebook four times per week, run local ads and create a monthly email newsletter."
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Maximum daily advertising budget (£)
              </label>
              <input
                className={input}
                type="number"
                min="0"
                step="1"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
              <p className="mt-1 text-xs text-gray-500">
                Planning only. This does not authorise or spend money.
              </p>
            </div>
          </div>
        </section>

        <section className={card}>
          <h2 className="text-lg font-semibold">Marketing channels</h2>
          <p className="mt-1 text-sm text-gray-500">
            Choose what ORBI should include in your strategy.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {[
              { label: "Social Media", value: social, set: setSocial, icon: "📱" },
              { label: "Paid Advertising", value: ads, set: setAds, icon: "📣" },
              { label: "Email Marketing", value: email, set: setEmail, icon: "✉️" }
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => item.set(!item.value)}
                className={`rounded-xl border p-5 text-left transition ${
                  item.value
                    ? "border-emerald-700 bg-emerald-50"
                    : "border-gray-200 bg-white"
                }`}
              >
                <div className="text-2xl">{item.icon}</div>
                <div className="mt-3 font-semibold">{item.label}</div>
                <div className="mt-2 text-xs text-gray-500">
                  {item.value ? "✓ Included" : "Not included"}
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className={card}>
          <h2 className="text-lg font-semibold">How should ORBI work?</h2>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode("assistant")}
              className={`rounded-xl border p-5 text-left ${
                mode === "assistant"
                  ? "border-emerald-700 bg-emerald-50"
                  : "border-gray-200"
              }`}
            >
              <div className="font-semibold">🤖 Assistant Mode</div>
              <p className="mt-2 text-sm text-gray-500">
                ORBI prepares your marketing for you to review.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode("autopilot")}
              className={`rounded-xl border p-5 text-left ${
                mode === "autopilot"
                  ? "border-emerald-700 bg-emerald-50"
                  : "border-gray-200"
              }`}
            >
              <div className="font-semibold">⚡ Autopilot Mode</div>
              <p className="mt-2 text-sm text-gray-500">
                Future option for approved automatic publishing and campaigns.
              </p>
            </button>
          </div>

          <p className="mt-4 text-xs text-amber-700">
            Autopilot is not active in this preview. Selecting it does not
            enable publishing, sending or advertising.
          </p>
        </section>

        <button
          type="button"
          onClick={preparePlan}
          disabled={loading}
          className="w-full rounded-xl bg-[#104b3c] px-6 py-4 font-semibold text-white hover:bg-[#0b392d]"
        >
          {loading ? "✨ ORBI is thinking..." : "✨ Generate My AI Marketing Plan"}
        </button>

        {message && (
          <section className={card}>
            <h2 className="mb-3 text-lg font-semibold">Your marketing brief</h2>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-gray-700">
              {message.replace(/\\n/g, "\n")}
            </pre>
          </section>
        )}

        {Object.keys(drafts).length > 0 && (
          <section className="space-y-5">
            <div>
              <h2 className="text-2xl font-semibold">
                Your AI Marketing Workspace
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Review and edit the content ORBI has created.
                Everything remains a draft.
              </p>
            </div>

            {[
              { key: "Social Media", title: "📱 Social Media Content" },
              { key: "Paid Advertising", title: "📣 Meta Advertising" },
              { key: "Email Marketing", title: "✉️ Email Marketing" }
            ].filter(item => drafts[item.key] !== undefined)
              .map(item => (
                <article key={item.key} className={card}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold">
                      {item.title}
                    </h3>
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                      Draft · Not published
                    </span>
                  </div>

                  <textarea
                    className="min-h-[300px] w-full rounded-xl border border-gray-200 p-4 font-mono text-sm leading-7 outline-none focus:border-emerald-700"
                    value={drafts[item.key]}
                    onChange={event =>
                      setDrafts(previous => ({
                        ...previous,
                        [item.key]: event.target.value
                      }))
                    }
                  />

                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        navigator.clipboard.writeText(drafts[item.key])
                      }
                      className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-gray-50"
                    >
                      Copy Content
                    </button>
                  </div>
                </article>
              ))}
          </section>
        )}


        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">
                📅 30-Day Marketing Calendar
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Plan and edit your upcoming marketing activities.
              </p>
            </div>

            <button
              type="button"
              onClick={createCalendar}
              className="rounded-xl bg-[#104b3c] px-5 py-3 text-sm font-semibold text-white"
            >
              Generate 30-Day Calendar
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <label className="flex items-center gap-3 text-sm font-semibold text-emerald-900">
              <input
                type="checkbox"
                checked={autoSaveEnabled}
                onChange={event => {
                  const enabled = event.target.checked;

                  autoSaveEnabledRef.current = enabled;
                  autoSaveRevision.current += 1;

                  if (enabled) {
                    autoSaveBaseline.current = Object.fromEntries(
                      calendar.map(item => [
                        item.id,
                        calendarEntrySignature(item)
                      ])
                    );
                  }

                  setAutoSaveEnabled(enabled);
                  setAutoSaveStatus(
                    event.target.checked
                      ? "Automatic saving enabled. Future edits will save after 2 seconds."
                      : "Automatic cloud saving is off."
                  );
                }}
              />
              Enable Automatic Cloud Saving
            </label>

            <p className="mt-2 text-xs text-emerald-800">
              V20 uses the existing cloud calendar.
              Automatic saving is disabled by default.
              Ready and Completed are local planning labels only.
            </p>

            <p className="mt-2 text-xs text-gray-600" role="status">
              {autoSaveStatus}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={saveCalendarToCloud}
              disabled={cloudBusy || calendar.length === 0}
              className="rounded-xl border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-800 disabled:opacity-50"
            >
              ☁️ Save to Cloud
            </button>

            <button
              type="button"
              onClick={loadCalendarFromCloud}
              disabled={cloudBusy}
              className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50"
            >
              ☁️ Load from Cloud
            </button>
          </div>

          {cloudMessage && (
            <p className="mt-3 text-sm text-gray-700" role="status">
              {cloudMessage}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={addCalendarActivity}
              className="rounded-xl bg-[#104b3c] px-4 py-3 text-sm font-semibold text-white"
            >
              + Add Activity
            </button>

            <button
              type="button"
              onClick={exportCalendarCSV}
              disabled={calendar.length === 0}
              className="rounded-xl border border-emerald-700 px-4 py-3 text-sm font-semibold text-emerald-800 disabled:opacity-50"
            >
              ↓ Export CSV
            </button>

            <div className="flex overflow-hidden rounded-xl border border-gray-300">
              <button
                type="button"
                onClick={() => setCalendarView("list")}
                aria-pressed={calendarView === "list"}
                className={`px-4 py-3 text-sm font-semibold ${
                  calendarView === "list"
                    ? "bg-[#104b3c] text-white"
                    : "bg-white text-gray-700"
                }`}
              >
                List View
              </button>

              <button
                type="button"
                onClick={() => setCalendarView("weekly")}
                aria-pressed={calendarView === "weekly"}
                className={`px-4 py-3 text-sm font-semibold ${
                  calendarView === "weekly"
                    ? "bg-[#104b3c] text-white"
                    : "bg-white text-gray-700"
                }`}
              >
                Weekly View
              </button>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-emerald-900">
                Marketing Plan Progress
              </p>
              <p className="text-sm font-bold text-emerald-900">
                {completedPercent}% Completed
              </p>
            </div>

            <div
              className="mt-3 h-3 overflow-hidden rounded-full bg-emerald-100"
              role="progressbar"
              aria-label="Marketing plan completion"
              aria-valuenow={completedPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-emerald-700 transition-all"
                style={{ width: `${completedPercent}%` }}
              />
            </div>

            <p className="mt-3 text-xs text-emerald-800">
              {calendarCounts.draft} Draft ·
              {" "}{calendarCounts.ready} Ready ·
              {" "}{calendarCounts.completed} Completed
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["Total Activities", calendarCounts.total],
              ["Draft", calendarCounts.draft],
              ["Ready", calendarCounts.ready],
              ["Completed", calendarCounts.completed]
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-gray-200 bg-gray-50 p-4"
              >
                <p className="text-xs font-medium text-gray-500">{label}</p>
                <p className="mt-2 text-2xl font-bold text-[#104b3c]">
                  {value}
                </p>
              </div>
            ))}
          </div>


          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <h3 className="text-lg font-bold text-[#104b3c]">
              Campaign Management
            </h3>

            <p className="mt-2 text-sm text-emerald-900">
              Organise draft activities into campaigns.
              Campaign budgets are planning figures only.
            </p>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <input
                type="text"
                aria-label="Campaign name"
                placeholder="Campaign name"
                value={campaignName}
                onChange={event => setCampaignName(event.target.value)}
                className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
              />

              <input
                type="text"
                aria-label="Campaign goal"
                placeholder="Campaign goal"
                value={campaignGoal}
                onChange={event => setCampaignGoal(event.target.value)}
                className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
              />

              <input
                type="number"
                aria-label="Campaign budget"
                placeholder="Campaign budget"
                min="0"
                step="0.01"
                value={campaignBudget}
                onChange={event => setCampaignBudget(event.target.value)}
                className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
              />
            </div>

            <button
              type="button"
              onClick={addCampaign}
              className="mt-4 rounded-xl bg-[#104b3c] px-4 py-3 text-sm font-semibold text-white"
            >
              + Create Campaign
            </button>

            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <div className="rounded-xl bg-white p-4">
                <p className="text-xs text-gray-500">Campaigns</p>
                <p className="mt-1 text-2xl font-bold text-[#104b3c]">
                  {campaigns.length}
                </p>
              </div>

              <div className="rounded-xl bg-white p-4">
                <p className="text-xs text-gray-500">Total Planned Budget</p>
                <p className="mt-1 text-2xl font-bold text-[#104b3c]">
                  £{campaignBudgetTotal.toFixed(2)}
                </p>
              </div>

              <div className="rounded-xl bg-white p-4">
                <p className="text-xs text-gray-500">Assigned Activities</p>
                <p className="mt-1 text-2xl font-bold text-[#104b3c]">
                  {calendar.filter(item =>
                    campaigns.some(campaign =>
                      campaign.id === activityPlanning[item.id]?.campaignId
                    )
                  ).length}
                </p>
              </div>
            </div>

            {campaigns.length > 0 && (
              <div className="mt-4 space-y-2">
                {campaigns.map(campaign => (
                  <div
                    key={campaign.id}
                    className="rounded-xl border border-emerald-100 bg-white p-4"
                  >
                    <p className="font-semibold text-[#104b3c]">
                      {campaign.name}
                    </p>
                    <p className="mt-1 text-xs text-gray-600">
                      {campaign.goal || "No goal entered"} ·
                      {" "}Budget £{campaign.budget.toFixed(2)} ·
                      {" "}{calendar.filter(item =>
                        activityPlanning[item.id]?.campaignId === campaign.id
                      ).length} activities
                    </p>
                  </div>
                ))}
              </div>
            )}

            <p className="mt-4 text-xs text-emerald-800">
              Campaigns, assignments and priorities are stored locally
              in V22. They are not synchronised to Supabase.
            </p>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <input
              type="search"
              placeholder="Search activities..."
              aria-label="Search calendar activities"
              value={calendarSearch}
              onChange={event => setCalendarSearch(event.target.value)}
              className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
            />

            <select
              aria-label="Filter by marketing channel"
              value={channelFilter}
              onChange={event => setChannelFilter(event.target.value)}
              className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
            >
              {[
                "All Channels",
                "Social Media",
                "Meta Ads",
                "Email Marketing"
              ].map(channel => (
                <option key={channel} value={channel}>{channel}</option>
              ))}
            </select>

            <select
              aria-label="Filter by planning status"
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
              className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
            >
              {["All Statuses", ...calendarStatuses].map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="mt-3">
            <label className="block text-xs font-semibold text-gray-600">
              Filter by Campaign
              <select
                aria-label="Filter by campaign"
                value={campaignFilter}
                onChange={event => setCampaignFilter(event.target.value)}
                className="mt-2 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm md:max-w-md"
              >
                <option value="All Campaigns">All Campaigns</option>
                <option value="Unassigned">Unassigned</option>
                {campaigns.map(campaign => (
                  <option key={campaign.id} value={campaign.id}>
                    {campaign.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Showing {campaignFilteredCalendar.length} of {calendar.length} activities.
            Ready and Completed are local planning labels only.
          </p>

          {calendar.length > 0 && campaignFilteredCalendar.length === 0 && (
            <p className="mt-5 rounded-xl bg-gray-50 p-5 text-sm text-gray-500">
              No activities match your search or filters.
            </p>
          )}

          {calendar.length > 0 && calendarView === "weekly" && (
            <div className="mt-6 space-y-5">
              {Object.entries(campaignWeeklyCalendar)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([week, items]) => (
                  <section
                    key={week}
                    className="rounded-xl border border-gray-200 bg-white p-5"
                  >
                    <h3 className="text-base font-bold text-[#104b3c]">
                      Week commencing {week}
                    </h3>

                    <div className="mt-4 space-y-3">
                      {items.map(item => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                        >
                          <p className="text-xs font-semibold text-gray-500">
                            {item.date} · {item.channel}
                          </p>

                          <p className="mt-1 text-xs text-emerald-800">
                            {item.status || "Draft"} · Planning only
                          </p>
                          <p className="mt-1 text-xs text-gray-600">
                            {campaignNameForActivity(item.id)} ·
                            {" "}{activityPlanning[item.id]?.priority || "Medium"} priority
                          </p>

                          <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                            {item.activity}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
            </div>
          )}

          {calendar.length > 0 && calendarView === "list" && (
            <div className="mt-6 space-y-3">
              {campaignFilteredCalendar.map(item => (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5"
                >
                  <input
                    type="date"
                    className="rounded-lg border p-2 text-sm"
                    value={item.date}
                    onChange={e =>
                      setCalendar(previous =>
                        previous.map(entry =>
                          entry.id === item.id
                            ? { ...entry, date: e.target.value }
                            : entry
                        )
                      )
                    }
                  />

                  <div>
                    <label className="block text-xs font-semibold text-gray-600">
                      Marketing Channel
                      <select
                        value={item.channel}
                        onChange={event =>
                          updateCalendarChannel(item.id, event.target.value)
                        }
                        className="mt-1 block rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800"
                      >
                        {marketingChannels.map(channel => (
                          <option key={channel} value={channel}>
                            {channel}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p className="mt-1 text-xs text-amber-700">
                      {calendarStatuses.includes(item.status)
                        ? item.status
                        : "Draft"} · Planning only · Not scheduled
                    </p>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="text-xs font-semibold text-gray-600">
                      Campaign
                      <select
                        aria-label="Assign activity to campaign"
                        value={activityPlanning[item.id]?.campaignId || ""}
                        onChange={event =>
                          assignCampaign(item.id, event.target.value)
                        }
                        className="mt-2 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Unassigned</option>
                        {campaigns.map(campaign => (
                          <option key={campaign.id} value={campaign.id}>
                            {campaign.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-xs font-semibold text-gray-600">
                      Priority
                      <select
                        aria-label="Activity priority"
                        value={activityPlanning[item.id]?.priority || "Medium"}
                        onChange={event =>
                          updatePriority(
                            item.id,
                            event.target.value as ActivityPlanning["priority"]
                          )
                        }
                        className="mt-2 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-xs font-semibold text-gray-600">
                      Planning Status
                      <select
                        value={calendarStatuses.includes(item.status)
                          ? item.status
                          : "Draft"}
                        onChange={event =>
                          updateCalendarStatus(item.id, event.target.value)
                        }
                        className="ml-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      >
                        {calendarStatuses.map(status => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      onClick={() => duplicateCalendarActivity(item)}
                      className="rounded-lg border border-emerald-700 px-3 py-2 text-xs font-semibold text-emerald-800"
                    >
                      Duplicate
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteCalendarActivity(item)}
                      className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-700"
                    >
                      Delete
                    </button>
                  </div>

                  <div className="md:col-span-3 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={calendarBusy !== null}
                      onClick={() => generateCalendarContent(item)}
                      className="rounded-lg bg-[#104b3c] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      {calendarBusy === item.id
                        ? "✨ ORBI is writing..."
                        : "✨ Generate AI Content"}
                    </button>
                    <span className="text-xs text-gray-500">
                      Editable draft only · Nothing is published or sent
                    </span>
                    {calendarError[item.id] && (
                      <p className="w-full text-sm text-red-700">
                        {calendarError[item.id]}
                      </p>
                    )}
                  </div>

                  <textarea
                    className="min-h-[240px] w-full resize-y rounded-xl border border-gray-200 bg-gray-50 p-4 font-mono text-sm leading-7 outline-none focus:border-emerald-700"
                    rows={2}
                    value={item.activity}
                    onChange={e =>
                      setCalendar(previous =>
                        previous.map(entry =>
                          entry.id === item.id
                            ? { ...entry, activity: e.target.value }
                            : entry
                        )
                      )
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {calendar.length === 0 && (
            <p className="mt-5 rounded-xl bg-gray-50 p-5 text-sm text-gray-500">
              Generate a calendar to see your next 30 days of marketing.
            </p>
          )}

          <p className="mt-4 text-xs text-gray-500">
            Planning only. Calendar activities are not published,
            scheduled, emailed or connected to advertising accounts.
          </p>
        </section>


        <section className={card}>
          <h2 className="text-xl font-bold text-emerald-900" id="orbi-analytics">Campaign planning analytics</h2>
          <p className="mt-2 text-sm text-gray-600">Planning data only — not advertising reach, sales, spend or ROI.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Activities", calendar.length],
              ["Completed", calendarCounts.completed],
              ["Completion", `${completedPercent}%`],
              ["Planned budget", `£${campaignBudgetTotal.toFixed(2)}`],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl bg-emerald-50 p-4">
                <div className="text-xs text-gray-600">{label}</div>
                <div className="mt-1 text-2xl font-bold text-emerald-900">{value}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div>
              <h3 className="font-semibold">By channel</h3>
              {marketingChannels.map(channel => {
                const count = calendar.filter(item => item.channel === channel).length;
                return <div key={channel} className="mt-2 text-sm">{channel}: {count}</div>;
              })}
            </div>
            <div>
              <h3 className="font-semibold">By priority</h3>
              {(["High", "Medium", "Low"] as const).map(priority => (
                <div key={priority} className="mt-2 text-sm">{priority}: {calendar.filter(item => (activityPlanning[item.id]?.priority || "Medium") === priority).length}</div>
              ))}
            </div>
          </div>
          <h3 className="mt-5 font-semibold">Campaign progress</h3>
          <div className="mt-3 space-y-3">
            {campaigns.map(campaign => {
              const items = calendar.filter(item => activityPlanning[item.id]?.campaignId === campaign.id);
              const done = items.filter(item => item.status === "Completed").length;
              const percentage = items.length ? Math.round(done / items.length * 100) : 0;
              return <div key={campaign.id} className="rounded-xl border p-3">
                <div className="flex justify-between gap-3 text-sm"><strong>{campaign.name}</strong><span>{done}/{items.length} completed · {percentage}% · £{campaign.budget.toFixed(2)} planned</span></div>
                <div className="mt-2 h-2 overflow-hidden rounded bg-gray-100"><div className="h-2 rounded bg-emerald-600" style={{width: `${percentage}%`}} /></div>
              </div>;
            })}
            {campaigns.length === 0 && <p className="text-sm text-gray-500">Create a campaign to see progress.</p>}
          </div>
        </section>


        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-xl font-bold text-emerald-900" id="orbi-workspace">ORBI Marketing Workspace</h2><p className="text-sm text-gray-500">Strategy, content library and campaign workflow. Drafts only.</p></div>
            <button className="rounded-xl border px-4 py-2 text-sm" onClick={orbiExportWorkspace}>Export V30 backup</button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {(["overview", "strategy", "content", "workflow"] as const).map(tab => <button key={tab} className={`rounded-xl px-4 py-2 text-sm ${orbiTab === tab ? "bg-emerald-800 text-white" : "bg-gray-100"}`} onClick={() => setOrbiTab(tab)}>{tab.charAt(0).toUpperCase() + tab.slice(1)}</button>)}
          </div>
          {orbiWorkspaceMessage && <p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm">{orbiWorkspaceMessage}</p>}
          {orbiTab === "overview" && <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">{[["Strategy briefs", orbiStrategies.length], ["Saved content drafts", orbiContent.length], ["Open milestones", orbiWorkflows.filter(item => !item.completed).length]].map(([label, count]) => <div key={String(label)} className="rounded-xl bg-gray-50 p-4"><div className="text-sm text-gray-600">{label}</div><strong className="text-2xl">{count}</strong></div>)}</div>
            <p className="text-sm text-gray-600">The existing AI generator, campaign manager and calendar remain available above and below this workspace.</p>
            <div className="rounded-xl border p-4"><h3 className="font-semibold">Optional cloud sync for strategy, content and milestones</h3><p className="mt-1 text-xs text-gray-500">Requires the V30 Supabase migration. Manual only. Calendar and campaign data are separate; campaign assignments are browser-local.</p><div className="mt-3 flex gap-2"><button disabled={orbiCloudBusy} onClick={() => void orbiWorkspaceCloud("POST")} className="rounded-lg bg-emerald-800 px-3 py-2 text-sm text-white disabled:opacity-50">Save workspace to cloud</button><button disabled={orbiCloudBusy} onClick={() => void orbiWorkspaceCloud("GET")} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50">Load workspace from cloud</button></div></div>
          </div>}
          {orbiTab === "strategy" && <div className="mt-4 space-y-3">
            <p className="text-sm text-gray-600">Uses the business and goal fields above. Save a structured brief; generate AI channel content using the existing generator.</p>
            <input aria-label="Target audience" className={input} placeholder="Target audience" value={orbiAudience} onChange={e => setOrbiAudience(e.target.value)} />
            <input aria-label="Brand tone" className={input} placeholder="Brand tone" value={orbiTone} onChange={e => setOrbiTone(e.target.value)} />
            <textarea aria-label="Strategy notes" className={input} placeholder="Services, offers, positioning and notes" value={orbiNotes} onChange={e => setOrbiNotes(e.target.value)} rows={3} />
            <button className="rounded-xl bg-emerald-800 px-4 py-2 text-sm text-white" onClick={orbiSaveStrategy}>Save strategy brief</button>
            {orbiStrategies.map(item => <article key={item.id} className="rounded-xl border p-4"><div className="flex justify-between gap-2"><strong>{item.name}</strong><button className="text-sm text-red-700" onClick={() => { if (window.confirm("Delete this strategy brief?")) setOrbiStrategies(previous => previous.filter(entry => entry.id !== item.id)); }}>Delete</button></div><p className="mt-2 whitespace-pre-wrap text-sm">Goal: {item.objective}{"\n"}Audience: {item.audience}{"\n"}Tone: {item.tone}{"\n"}{item.notes}</p></article>)}
          </div>}
          {orbiTab === "content" && <div className="mt-4 space-y-3">
            <p className="text-sm text-gray-600">Create or paste AI-generated content here to build a reusable draft library.</p>
            <input aria-label="Draft title" className={input} placeholder="Draft title" value={orbiDraftTitle} onChange={e => setOrbiDraftTitle(e.target.value)} />
            <div className="grid gap-3 sm:grid-cols-2"><select aria-label="Content channel" className={input} value={orbiDraftChannel} onChange={e => setOrbiDraftChannel(e.target.value)}>{marketingChannels.map(channel => <option key={channel}>{channel}</option>)}</select><select aria-label="Content campaign" className={input} value={orbiDraftCampaign} onChange={e => setOrbiDraftCampaign(e.target.value)}><option value="">No campaign</option>{campaigns.map(campaign => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}</select></div>
            <textarea aria-label="Content draft" className={input} rows={6} placeholder="Paste or write draft content" value={orbiDraftBody} onChange={e => setOrbiDraftBody(e.target.value)} />
            <button className="rounded-xl bg-emerald-800 px-4 py-2 text-sm text-white" onClick={orbiSaveDraft}>Save content draft</button>
            {orbiContent.map(item => <article key={item.id} className="rounded-xl border p-4"><div className="flex flex-wrap justify-between gap-2"><strong>{item.title}</strong><span className="text-xs text-gray-500">{item.channel}</span></div><textarea aria-label={`Edit ${item.title}`} className={`${input} mt-2`} rows={4} value={item.body} onChange={e => setOrbiContent(previous => previous.map(entry => entry.id === item.id ? {...entry, body: e.target.value} : entry))}/><div className="mt-2 flex gap-3"><button className="text-sm text-emerald-800" onClick={() => void navigator.clipboard.writeText(item.body).then(() => setOrbiWorkspaceMessage("Copied draft.")).catch(() => setOrbiWorkspaceMessage("Clipboard access failed."))}>Copy</button><button className="text-sm text-red-700" onClick={() => { if (window.confirm("Delete this content draft?")) setOrbiContent(previous => previous.filter(entry => entry.id !== item.id)); }}>Delete</button></div></article>)}
          </div>}
          {orbiTab === "workflow" && <div className="mt-4 space-y-3">
            <input aria-label="Milestone" className={input} placeholder="Campaign milestone or task" value={orbiMilestone} onChange={e => setOrbiMilestone(e.target.value)} />
            <div className="grid gap-3 sm:grid-cols-2"><input aria-label="Due date" className={input} type="date" value={orbiDueDate} onChange={e => setOrbiDueDate(e.target.value)} /><select aria-label="Milestone campaign" className={input} value={orbiMilestoneCampaign} onChange={e => setOrbiMilestoneCampaign(e.target.value)}><option value="">No campaign</option>{campaigns.map(campaign => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}</select></div>
            <button className="rounded-xl bg-emerald-800 px-4 py-2 text-sm text-white" onClick={orbiAddMilestone}>Add milestone</button>
            {orbiWorkflows.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={item.completed} onChange={e => setOrbiWorkflows(previous => previous.map(entry => entry.id === item.id ? {...entry, completed: e.target.checked} : entry))}/><span className={item.completed ? "line-through" : ""}>{item.milestone}</span></label><div className="flex gap-3 text-xs"><span>{item.dueDate || "No due date"}</span><button className="text-red-700" onClick={() => { if (window.confirm("Delete this milestone?")) setOrbiWorkflows(previous => previous.filter(entry => entry.id !== item.id)); }}>Delete</button></div></div>)}
          </div>}
        </section>

        <footer className="py-4 text-center text-xs text-gray-400">
          ORBI AI Marketing V30 · Internal preview · No live publishing
        </footer>
      </div>
    </main>
  );
}
