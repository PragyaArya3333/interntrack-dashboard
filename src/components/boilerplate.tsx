"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { NavLink } from "react-router";
import {
  ArrowRightIcon,
  GithubIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
import { siteConfig } from "@/config/site.config";
import ThemeToggler from "@/components/theme/toggler";
import { Button } from "@/components/ui/button";

type AppStatus = "Applied" | "OA" | "Interview" | "Rejected" | "Offer";
type FilterStatus = AppStatus | "All";
type SortOption = "recent" | "deadline" | "company";

type ApplicationItem = {
  id: number;
  company: string;
  role: string;
  location: string;
  status: AppStatus;
  date: string;
  deadline: string;
  notes: string;
  nextAction: string;
};

type ApplicationForm = {
  company: string;
  role: string;
  location: string;
  status: AppStatus;
  date: string;
  deadline: string;
  notes: string;
  nextAction: string;
};

const STATUS_OPTIONS: AppStatus[] = [
  "Applied",
  "OA",
  "Interview",
  "Rejected",
  "Offer",
];

const FILTER_OPTIONS: FilterStatus[] = ["All", ...STATUS_OPTIONS];

const INITIAL_APPLICATIONS: ApplicationItem[] = [
  {
    id: 1,
    company: "Google",
    role: "Frontend Developer Intern",
    location: "Bengaluru",
    status: "Interview",
    date: "2026-03-22",
    deadline: "2026-03-30",
    notes: "Round 2 focuses on React, JavaScript, and UI fundamentals.",
    nextAction: "Prepare for the Google technical interview scheduled this week.",
  },
  {
    id: 2,
    company: "Adobe",
    role: "UI Engineer Intern",
    location: "Noida",
    status: "Applied",
    date: "2026-03-24",
    deadline: "2026-03-31",
    notes: "Resume submitted through careers portal with portfolio link.",
    nextAction: "Track recruiter response and shortlist preparation topics.",
  },
  {
    id: 3,
    company: "Amazon",
    role: "SDE Intern",
    location: "Hyderabad",
    status: "OA",
    date: "2026-03-20",
    deadline: "2026-03-28",
    notes: "Online assessment includes DSA and problem solving.",
    nextAction: "Complete the Amazon online assessment before the weekend.",
  },
  {
    id: 4,
    company: "Atlassian",
    role: "Frontend Engineer Intern",
    location: "Remote",
    status: "Offer",
    date: "2026-03-18",
    deadline: "Completed",
    notes: "Offer received after frontend and behavioral rounds.",
    nextAction: "Review offer details and compare with other opportunities.",
  },
];

const INITIAL_FORM: ApplicationForm = {
  company: "",
  role: "",
  location: "",
  status: "Applied",
  date: "",
  deadline: "",
  notes: "",
  nextAction: "",
};

const USER_STORAGE_KEY = "interntrack-user-applications";

function loadUserApplications(): ApplicationItem[] {
  if (typeof window === "undefined") return [];

  try {
    const saved = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatDateDisplay(value: string) {
  if (!value || value === "Completed") return value;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return value;
}

function toTimeValue(value: string, fallback = Number.POSITIVE_INFINITY) {
  if (!value || value === "Completed") return fallback;

  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);

  const time = parsed.getTime();
  return Number.isNaN(time) ? fallback : time;
}

function sortApplications(items: ApplicationItem[], sortBy: SortOption) {
  const copied = [...items];

  if (sortBy === "company") {
    return copied.sort((a, b) => a.company.localeCompare(b.company));
  }

  if (sortBy === "deadline") {
    return copied.sort(
      (a, b) => toTimeValue(a.deadline) - toTimeValue(b.deadline)
    );
  }

  return copied.sort((a, b) => toTimeValue(b.date, 0) - toTimeValue(a.date, 0));
}

function filterAndSortApplications(
  items: ApplicationItem[],
  searchText: string,
  statusFilter: FilterStatus,
  sortBy: SortOption
) {
  const query = searchText.trim().toLowerCase();

  const filtered = items.filter((item) => {
    const matchesSearch =
      !query ||
      item.company.toLowerCase().includes(query) ||
      item.role.toLowerCase().includes(query) ||
      item.location.toLowerCase().includes(query) ||
      item.notes.toLowerCase().includes(query) ||
      item.nextAction.toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return sortApplications(filtered, sortBy);
}

function getStatusClasses(status: AppStatus) {
  switch (status) {
    case "Offer":
      return "bg-green-500/10 text-green-600 border-green-500/20";
    case "Interview":
      return "bg-blue-500/10 text-blue-600 border-blue-500/20";
    case "OA":
      return "bg-amber-500/10 text-amber-600 border-amber-500/20";
    case "Applied":
      return "bg-purple-500/10 text-purple-600 border-purple-500/20";
    case "Rejected":
      return "bg-red-500/10 text-red-600 border-red-500/20";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

function getDeadlineClasses(deadline: string) {
  if (!deadline || deadline === "Completed") {
    return "bg-muted text-muted-foreground border-border";
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil(
    (toTimeValue(deadline) - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) return "bg-red-500/10 text-red-600 border-red-500/20";
  if (diffDays <= 3) return "bg-amber-500/10 text-amber-600 border-amber-500/20";
  return "bg-green-500/10 text-green-600 border-green-500/20";
}

function getOverviewStats(applications: ApplicationItem[]) {
  const inProgress = applications.filter((item) =>
    ["Applied", "OA", "Interview"].includes(item.status)
  ).length;

  const offers = applications.filter((item) => item.status === "Offer").length;

  const upcomingDeadlines = applications.filter((item) => {
    if (!item.deadline || item.deadline === "Completed") return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const diffDays = Math.ceil(
      (toTimeValue(item.deadline) - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    return diffDays >= 0 && diffDays <= 7;
  }).length;

  return [
    {
      label: "Total Applications",
      value: String(applications.length),
      note: "Saved applications only",
    },
    {
      label: "In Progress",
      value: String(inProgress),
      note: "Applied, OA, Interview",
    },
    {
      label: "Offers",
      value: String(offers),
      note: "Saved applications only",
    },
    {
      label: "Upcoming Deadlines",
      value: String(upcomingDeadlines),
      note: "Next 7 days",
    },
  ];
}

function ApplicationCard({
  item,
  editable = false,
  onStatusChange,
  onDelete,
}: {
  item: ApplicationItem;
  editable?: boolean;
  onStatusChange?: (id: number, value: AppStatus) => void;
  onDelete?: (id: number) => void;
}) {
  return (
    <div className="p-5 rounded-2xl border border-border/50 bg-background/60">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">{item.company}</h3>
            <p className="text-muted-foreground">{item.role}</p>
            <p className="text-sm text-muted-foreground">{item.location}</p>
          </div>

          <div className="space-y-2 lg:text-right">
            <span
              className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getStatusClasses(
                item.status
              )}`}
            >
              {item.status}
            </span>
            <p className="text-sm text-muted-foreground">
              Applied: {formatDateDisplay(item.date)}
            </p>
            <div className="flex lg:justify-end">
              <span
                className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getDeadlineClasses(
                  item.deadline
                )}`}
              >
                Deadline: {formatDateDisplay(item.deadline)}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Notes
            </p>
            <p className="text-sm text-muted-foreground mt-1">{item.notes}</p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Next Action
            </p>
            <p className="text-sm text-muted-foreground mt-1">{item.nextAction}</p>
          </div>
        </div>

        {editable ? (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Update Stage
              </label>
              <select
                value={item.status}
                onChange={(e) =>
                  onStatusChange?.(item.id, e.target.value as AppStatus)
                }
                className="w-full mt-1 rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onDelete?.(item.id)}
              className="w-full rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-500/15"
            >
              <span className="inline-flex items-center gap-2">
                <Trash2Icon className="w-4 h-4" />
                Delete Entry
              </span>
            </button>
          </div>
        ) : (
          <div className="pt-1">
            <span className="inline-flex px-3 py-1 rounded-full text-xs font-medium border bg-primary/10 text-primary border-primary/20">
              Demo Entry
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border/50 bg-background/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-8">
              <NavLink to="/" className="text-xl font-bold text-primary">
                {siteConfig.name}
              </NavLink>

              <div className="hidden md:flex space-x-6">
                <NavLink
                  to="/"
                  className={({ isActive }) =>
                    `text-sm transition-colors ${
                      isActive
                        ? "text-primary font-medium"
                        : "text-muted-foreground hover:text-foreground"
                    }`
                  }
                >
                  Dashboard
                </NavLink>

                <NavLink
                  to="/docs"
                  className={({ isActive }) =>
                    `text-sm transition-colors ${
                      isActive
                        ? "text-primary font-medium"
                        : "text-muted-foreground hover:text-foreground"
                    }`
                  }
                >
                  Workflow
                </NavLink>

                <NavLink
                  to="/examples"
                  className={({ isActive }) =>
                    `text-sm transition-colors ${
                      isActive
                        ? "text-primary font-medium"
                        : "text-muted-foreground hover:text-foreground"
                    }`
                  }
                >
                  Insights
                </NavLink>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="rounded-full" asChild>
                <a
                  href={siteConfig.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <GithubIcon className="w-4 h-4" />
                </a>
              </Button>
              <ThemeToggler />
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}

export function Home() {
  const [userApplications, setUserApplications] = useState<ApplicationItem[]>([]);
  const [hasLoadedUserApplications, setHasLoadedUserApplications] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("All");
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [formData, setFormData] = useState<ApplicationForm>(INITIAL_FORM);

  useEffect(() => {
    const savedApplications = loadUserApplications();
    setUserApplications(savedApplications);
    setHasLoadedUserApplications(true);
  }, []);

  useEffect(() => {
    if (!hasLoadedUserApplications) return;

    window.localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify(userApplications)
    );
  }, [userApplications, hasLoadedUserApplications]);

  const overviewStats = useMemo(
    () => getOverviewStats(userApplications),
    [userApplications]
  );

  const filteredDemoApplications = useMemo(
    () =>
      filterAndSortApplications(
        INITIAL_APPLICATIONS,
        searchText,
        statusFilter,
        sortBy
      ),
    [searchText, statusFilter, sortBy]
  );

  const filteredUserApplications = useMemo(
    () =>
      filterAndSortApplications(
        userApplications,
        searchText,
        statusFilter,
        sortBy
      ),
    [userApplications, searchText, statusFilter, sortBy]
  );

  const nextActions = useMemo(() => {
    return sortApplications(
      userApplications.filter((item) => item.status !== "Offer"),
      "deadline"
    )
      .slice(0, 4)
      .map((item) => `${item.company}: ${item.nextAction}`);
  }, [userApplications]);

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddApplication = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (
      !formData.company.trim() ||
      !formData.role.trim() ||
      !formData.location.trim() ||
      !formData.date ||
      !formData.deadline
    ) {
      alert("Please fill the required fields.");
      return;
    }

    const newApplication: ApplicationItem = {
      id: Date.now(),
      company: formData.company.trim(),
      role: formData.role.trim(),
      location: formData.location.trim(),
      status: formData.status,
      date: formData.date,
      deadline: formData.deadline,
      notes: formData.notes.trim() || "No notes added yet.",
      nextAction: formData.nextAction.trim() || "No next action added yet.",
    };

    setUserApplications((prev) => [newApplication, ...prev]);
    setFormData(INITIAL_FORM);
  };

  const handleStatusUpdate = (id: number, value: AppStatus) => {
    setUserApplications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: value } : item))
    );
  };

  const handleDelete = (id: number) => {
    setUserApplications((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="relative overflow-hidden">
      <div className="relative space-y-12">
        <section className="text-center space-y-8 pt-12">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-sm font-medium text-primary border border-primary/20">
              <span className="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
              Placement Workflow Dashboard
            </div>

            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold font-heading tracking-tighter">
              <span className="bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent">
                {siteConfig.title}
              </span>
            </h1>

            <p className="text-xl md:text-2xl text-muted-foreground max-w-4xl mx-auto leading-relaxed">
              {siteConfig.description}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button
              variant="default"
              size="lg"
              asChild
              className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg transition-all duration-300 px-8 py-6 text-lg"
            >
              <NavLink to="/docs">
                <span className="flex items-center gap-2">
                  Explore Workflow
                  <ArrowRightIcon className="size-5" />
                </span>
              </NavLink>
            </Button>

            <Button
              variant="outline"
              size="lg"
              asChild
              className="border-2 hover:bg-primary/5 transition-all duration-300 px-8 py-6 text-lg"
            >
              <a
                href={siteConfig.socials.github}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="flex items-center gap-2">
                  <GithubIcon className="w-5 h-5" />
                  View Source Code
                </span>
              </a>
            </Button>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {overviewStats.map((item) => (
            <div
              key={item.label}
              className="p-6 border border-border/50 rounded-2xl bg-gradient-to-br from-background to-muted/20"
            >
              <p className="text-sm text-muted-foreground">{item.label}</p>
              <h3 className="text-3xl font-bold mt-2">{item.value}</h3>
              <p className="text-sm text-primary mt-2">{item.note}</p>
            </div>
          ))}
        </section>

        <section className="p-8 border border-border/50 rounded-2xl bg-gradient-to-br from-background to-muted/20">
          <div className="flex items-center gap-2 mb-6">
            <SearchIcon className="w-5 h-5 text-muted-foreground" />
            <h2 className="text-2xl font-semibold">Search, Filter, and Sort</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">Search applications</label>
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search company, role, location..."
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Filter by status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
              >
                {FILTER_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Sort applications</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
              >
                <option value="recent">Most Recent Applied</option>
                <option value="deadline">Deadline Soonest</option>
                <option value="company">Company A-Z</option>
              </select>
            </div>
          </div>
        </section>

        <section className="p-8 border border-border/50 rounded-2xl bg-gradient-to-br from-background to-muted/20">
          <h2 className="text-2xl font-semibold mb-6">Add New Application</h2>

          <form onSubmit={handleAddApplication} className="grid gap-4 md:grid-cols-2">
            <input
              type="text"
              name="company"
              value={formData.company}
              onChange={handleInputChange}
              placeholder="Company Name *"
              className="rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
            />

            <input
              type="text"
              name="role"
              value={formData.role}
              onChange={handleInputChange}
              placeholder="Role *"
              className="rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
            />

            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              placeholder="Location *"
              className="rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
            />

            <select
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              className="rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              className="rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
            />

            <input
              type="date"
              name="deadline"
              value={formData.deadline}
              onChange={handleInputChange}
              className="rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
            />

            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              placeholder="Notes"
              rows={4}
              className="rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none resize-none"
            />

            <textarea
              name="nextAction"
              value={formData.nextAction}
              onChange={handleInputChange}
              placeholder="Next action"
              rows={4}
              className="rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none resize-none"
            />

            <div className="md:col-span-2">
              <button
                type="submit"
                className="rounded-xl bg-primary px-6 py-3 text-sm font-medium text-primary-foreground"
              >
                Add Application
              </button>
            </div>
          </form>
        </section>

        <section className="grid gap-8 lg:grid-cols-[1.5fr,1fr]">
          <div className="space-y-8">
            <div className="p-8 border border-border/50 rounded-2xl bg-gradient-to-br from-background to-muted/20">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-semibold">Current Application Pipeline</h2>
                  <p className="text-muted-foreground mt-1">
                    Track active applications, deadlines, and next actions.
                  </p>
                </div>
                <span className="text-sm px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Live Demo Data
                </span>
              </div>

              <div className="grid gap-4">
                {filteredDemoApplications.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-border text-sm text-muted-foreground">
                    No demo applications match your current search or filter.
                  </div>
                ) : (
                  filteredDemoApplications.map((item) => (
                    <ApplicationCard key={item.id} item={item} />
                  ))
                )}
              </div>
            </div>

            <div className="p-8 border border-border/50 rounded-2xl bg-gradient-to-br from-background to-muted/20">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-semibold">New Applications</h2>
                  <p className="text-muted-foreground mt-1">
                    Your added applications are stored separately here.
                  </p>
                </div>
                <span className="text-sm px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Saved Locally
                </span>
              </div>

              <div className="grid gap-4">
                {filteredUserApplications.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-border text-sm text-muted-foreground">
                    No new applications yet. Add one from the form above.
                  </div>
                ) : (
                  filteredUserApplications.map((item) => (
                    <ApplicationCard
                      key={item.id}
                      item={item}
                      editable
                      onStatusChange={handleStatusUpdate}
                      onDelete={handleDelete}
                    />
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="p-8 border border-border/50 rounded-2xl bg-gradient-to-br from-background to-muted/20">
              <h2 className="text-2xl font-semibold mb-4">Focus This Week</h2>
              <div className="space-y-3">
                {nextActions.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-border text-sm text-muted-foreground">
                    No saved application actions yet. Add an application to see your weekly focus.
                  </div>
                ) : (
                  nextActions.map((task, index) => (
                    <div
                      key={`${task}-${index}`}
                      className="flex items-start gap-3 p-3 rounded-xl bg-background/70 border border-border/40"
                    >
                      <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold mt-0.5">
                        {index + 1}
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {task}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="p-8 border border-border/50 rounded-2xl bg-gradient-to-br from-background to-muted/20">
              <h2 className="text-2xl font-semibold mb-4">Dashboard Highlights</h2>
              <div className="space-y-4">
                <div>
                  <p className="font-medium">Centralized application tracking</p>
                  <p className="text-sm text-muted-foreground">
                    Manage internship and job applications from one interface with company, role, deadline, and status details.
                  </p>
                </div>
                <div>
                  <p className="font-medium">Clear workflow visibility</p>
                  <p className="text-sm text-muted-foreground">
                    Monitor each opportunity through stages such as Applied, OA, Interview, Rejected, and Offer.
                  </p>
                </div>
                <div>
                  <p className="font-medium">Quick weekly planning</p>
                  <p className="text-sm text-muted-foreground">
                    Stay organized with priority tasks, upcoming deadlines, and summary metrics in a dashboard-style layout.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-8 md:grid-cols-3 pb-8">
          <div className="group p-8 border border-border/50 rounded-2xl bg-gradient-to-br from-background to-muted/20">
            <div className="space-y-4">
              <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary/70 rounded-xl flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-primary-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 17v-6h13M9 5h13M9 11h13M4 6h.01M4 12h.01M4 18h.01"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold">Application Tracking</h3>
              <p className="text-muted-foreground leading-relaxed">
                Organize company name, role, dates, deadlines, notes, and next actions in one structured interface.
              </p>
            </div>
          </div>

          <div className="group p-8 border border-border/50 rounded-2xl bg-gradient-to-br from-background to-muted/20">
            <div className="space-y-4">
              <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary/70 rounded-xl flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-primary-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold">Status Management</h3>
              <p className="text-muted-foreground leading-relaxed">
                Update each user-added application stage directly from the dashboard using clear visual status badges.
              </p>
            </div>
          </div>

          <div className="group p-8 border border-border/50 rounded-2xl bg-gradient-to-br from-background to-muted/20">
            <div className="space-y-4">
              <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary/70 rounded-xl flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-primary-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 3a1 1 0 012 0v18a1 1 0 11-2 0V3zm-7 8a1 1 0 011 1v9a1 1 0 11-2 0v-9a1 1 0 011-1zm14-4a1 1 0 011 1v13a1 1 0 11-2 0V8a1 1 0 011-1z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold">Analytics Overview</h3>
              <p className="text-muted-foreground leading-relaxed">
                View totals, offers, in-progress counts, and upcoming deadlines through summary cards.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function Docs() {
  const workflowSteps = [
    {
      title: "Add an application",
      description:
        "Use the form on the dashboard to create a record with company, role, location, status, dates, notes, and next action.",
    },
    {
      title: "Update the stage",
      description:
        "Change the status directly from each new application card to move it through Applied, OA, Interview, Rejected, or Offer.",
    },
    {
      title: "Track deadlines and notes",
      description:
        "Store assessment reminders, interview details, notes, and next actions so every application stays organized.",
    },
    {
      title: "Review progress weekly",
      description:
        "Use the dashboard cards, priority tasks, and filtered application list to review your current pipeline every week.",
    },
  ];

  const fields = [
    "Company Name",
    "Role",
    "Location",
    "Application Date",
    "Current Status",
    "Deadline",
    "Notes",
    "Next Action",
  ];

  return (
    <div className="max-w-5xl space-y-10">
      <div>
        <h1 className="text-3xl font-bold mb-3">Workflow</h1>
        <p className="text-lg text-muted-foreground">
          This dashboard is designed to help users manage internship and job applications in one structured place.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        {workflowSteps.map((step, index) => (
          <div
            key={step.title}
            className="p-6 rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/20"
          >
            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold mb-4">
              {index + 1}
            </div>
            <h2 className="text-xl font-semibold mb-2">{step.title}</h2>
            <p className="text-muted-foreground leading-relaxed">{step.description}</p>
          </div>
        ))}
      </section>

      <section className="p-8 rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/20">
        <h2 className="text-2xl font-semibold mb-4">Application Data Captured</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {fields.map((field) => (
            <div
              key={field}
              className="px-4 py-3 rounded-xl bg-background/70 border border-border/40 text-sm text-muted-foreground"
            >
              {field}
            </div>
          ))}
        </div>
      </section>

      <section className="p-8 rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/20">
        <h2 className="text-2xl font-semibold mb-4">Supported Status Workflow</h2>
        <div className="flex flex-wrap gap-3">
          {STATUS_OPTIONS.map((stage) => (
            <span
              key={stage}
              className={`inline-flex px-4 py-2 rounded-full text-sm font-medium border ${getStatusClasses(
                stage
              )}`}
            >
              {stage}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

export function Examples() {
  const [userApplications, setUserApplications] = useState<ApplicationItem[]>([]);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("All");
  const [sortBy, setSortBy] = useState<SortOption>("deadline");

  useEffect(() => {
    setUserApplications(loadUserApplications());
  }, []);

  const filteredApplications = useMemo(
    () =>
      filterAndSortApplications(
        userApplications,
        searchText,
        statusFilter,
        sortBy
      ),
    [userApplications, searchText, statusFilter, sortBy]
  );

  const stats = useMemo(
    () => getOverviewStats(filteredApplications),
    [filteredApplications]
  );

  const urgentDeadlines = useMemo(() => {
    return sortApplications(filteredApplications, "deadline")
      .filter((item) => item.deadline !== "Completed")
      .slice(0, 4);
  }, [filteredApplications]);

  return (
    <div className="max-w-5xl space-y-10">
      <div>
        <h1 className="text-3xl font-bold mb-3">Insights</h1>
        <p className="text-lg text-muted-foreground">
          Explore analytics and controls for your saved applications only.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="p-6 rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/20">
          <label className="block text-sm font-medium mb-2">Search</label>
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search company or role"
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
          />
        </div>

        <div className="p-6 rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/20">
          <label className="block text-sm font-medium mb-2">Filter</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
          >
            {FILTER_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="p-6 rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/20">
          <label className="block text-sm font-medium mb-2">Sort</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none"
          >
            <option value="deadline">Deadline Soonest</option>
            <option value="recent">Most Recent Applied</option>
            <option value="company">Company A-Z</option>
          </select>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className="p-6 rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/20"
          >
            <p className="text-sm text-muted-foreground">{item.label}</p>
            <h3 className="text-3xl font-bold mt-2">{item.value}</h3>
            <p className="text-sm text-primary mt-2">Saved applications only</p>
          </div>
        ))}
      </section>

      <section className="p-8 rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/20">
        <h2 className="text-2xl font-semibold mb-4">Status Badge System</h2>
        <div className="flex flex-wrap gap-3">
          {STATUS_OPTIONS.map((status) => (
            <span
              key={status}
              className={`inline-flex px-4 py-2 rounded-full text-sm font-medium border ${getStatusClasses(
                status
              )}`}
            >
              {status}
            </span>
          ))}
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-[1.2fr,0.8fr]">
        <div className="p-8 rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/20">
          <h2 className="text-2xl font-semibold mb-4">Filtered Application Preview</h2>
          <div className="space-y-4">
            {filteredApplications.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-border text-sm text-muted-foreground">
                No saved applications match the selected controls.
              </div>
            ) : (
              filteredApplications.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-border/40 bg-background/70"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                      <p className="font-medium">{item.company}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.role} • {item.location}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 md:justify-end">
                      <span
                        className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getStatusClasses(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                      <span
                        className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getDeadlineClasses(
                          item.deadline
                        )}`}
                      >
                        {formatDateDisplay(item.deadline)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="p-8 rounded-2xl border border-border/50 bg-gradient-to-br from-background to-muted/20">
          <h2 className="text-2xl font-semibold mb-4">Deadline Priority Section</h2>
          <div className="space-y-3">
            {urgentDeadlines.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No pending deadlines found in saved applications.
              </p>
            ) : (
              urgentDeadlines.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-border/40 bg-background/70"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{item.company}</p>
                      <p className="text-sm text-muted-foreground">{item.nextAction}</p>
                    </div>
                    <span
                      className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getDeadlineClasses(
                        item.deadline
                      )}`}
                    >
                      {formatDateDisplay(item.deadline)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}