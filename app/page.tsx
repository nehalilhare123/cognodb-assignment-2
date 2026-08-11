"use client";

import { useEffect, useMemo, useState } from "react";

type Skill = { name: string; level: string };
type Job = {
  id: string;
  title: string;
  location: string;
  level: string;
  company: string;
  industry: string;
  skills: Skill[];
};
type Recommendation = Job & { score: number; matchedSkills: string[] };
type Gap = { skill: string; peerCount: number; jobs: string[] };
type Person = { id: string; name: string; role: string };

export default function Home() {
  const [people, setPeople] = useState<Person[]>([]);
  const [personId, setPersonId] = useState("aarav");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [selected, setSelected] = useState<Job | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  async function loadPeople() {
    const response = await fetch("/api/people");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load profiles");
    setPeople(data.people);
  }

  async function loadRecommendations(id: string) {
    const response = await fetch(`/api/recommendations?personId=${encodeURIComponent(id)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not build recommendations");
    setRecommendations(data.recommendations);
    setGaps(data.gaps);
  }

  async function loadJobs(q = "") {
    setSearching(true);
    try {
      const response = await fetch(`/api/jobs?q=${encodeURIComponent(q)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load jobs");
      setJobs(data.jobs);
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        setError("");
        await Promise.all([loadPeople(), loadJobs(), loadRecommendations(personId)]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function changePerson(id: string) {
    setPersonId(id);
    setError("");
    try {
      await loadRecommendations(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load recommendations.");
    }
  }

  async function search() {
    try {
      setError("");
      await loadJobs(query);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed.");
    }
  }

  const stats = useMemo(() => ({
    jobs: jobs.length,
    skills: new Set(jobs.flatMap((j) => j.skills.map((s) => s.name))).size,
    companies: new Set(jobs.map((j) => j.company)).size
  }), [jobs]);

  if (loading) {
    return (
      <main className="min-h-screen grid place-items-center">
        <div className="card px-8 py-7 text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
          <p className="font-semibold">Connecting to the career graph…</p>
          <p className="mt-1 text-sm text-slate-500">Loading people, jobs and relationships.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pb-14">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="container-app flex items-center justify-between py-5">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-lg font-black text-white">S</div>
            <div>
              <p className="text-base font-extrabold tracking-tight">SkillPath</p>
              <p className="text-xs text-slate-500">Career exploration through connected data</p>
            </div>
          </div>
          <div className="pill">CognoDB • openCypher</div>
        </div>
      </header>

      <section className="container-app pt-10">
        <div className="grid gap-8 lg:grid-cols-[1.35fr_.65fr]">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-indigo-600">Graph-powered job discovery</p>
            <h1 className="max-w-3xl text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
              Find roles by following the skills that connect you.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
              SkillPath matches a candidate to jobs through shared skills, then explores second-degree connections to reveal useful skill gaps.
            </p>
          </div>

          <div className="card p-5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Explore as</label>
            <select
              value={personId}
              onChange={(e) => changePerson(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-semibold outline-none focus:border-indigo-500"
            >
              {people.map((person) => (
                <option key={person.id} value={person.id}>{person.name} — {person.role}</option>
              ))}
            </select>
            <p className="mt-3 text-sm text-slate-500">The recommendation engine uses the selected profile&apos;s graph relationships.</p>
          </div>
        </div>

        {error && (
          <div className="mt-7 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
            <strong>Connection issue:</strong> {error}
          </div>
        )}

        <div className="mt-8 grid grid-cols-3 gap-4">
          {[
            ["Jobs indexed", stats.jobs],
            ["Unique skills", stats.skills],
            ["Companies", stats.companies]
          ].map(([label, value]) => (
            <div className="card p-5" key={label}>
              <p className="text-2xl font-black">{value}</p>
              <p className="mt-1 text-sm text-slate-500">{label}</p>
            </div>
          ))}
        </div>

        <section className="mt-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black">Recommended for you</h2>
              <p className="mt-1 text-sm text-slate-500">Direct skill matches calculated inside CognoDB.</p>
            </div>
          </div>

          {recommendations.length === 0 ? (
            <div className="card p-8 text-center text-slate-500">No matching roles yet. Try adding more skills to the graph.</div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recommendations.map((job, index) => (
                <button
                  key={job.id}
                  onClick={() => setSelected(job)}
                  className="card fade-up text-left p-5 transition hover:-translate-y-1 hover:border-indigo-200"
                  style={{ animationDelay: `${index * 45}ms` }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-extrabold">{job.title}</p>
                      <p className="mt-1 text-sm font-semibold text-indigo-600">{job.company}</p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-700">{job.score}% match</span>
                  </div>
                  <p className="mt-4 text-sm text-slate-500">{job.location} · {job.level}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {job.skills.slice(0, 4).map((skill) => <span className="pill" key={skill.name}>{skill.name}</span>)}
                  </div>
                  <p className="mt-4 text-xs font-semibold text-slate-400">Matched: {job.matchedSkills.join(" · ")}</p>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="card p-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-black">Graph skill gaps</h2>
                <p className="mt-1 text-sm text-slate-500">Skills found through people who share a skill with you.</p>
              </div>
              <span className="pill">2+ hops</span>
            </div>
            <div className="mt-5 space-y-3">
              {gaps.length === 0 ? (
                <p className="text-sm text-slate-500">No second-degree gaps found.</p>
              ) : gaps.map((gap) => (
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4" key={gap.skill}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{gap.skill}</span>
                    <span className="text-xs font-bold text-slate-500">{gap.peerCount} peer{gap.peerCount === 1 ? "" : "s"}</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500">Appears in jobs such as {gap.jobs.join(", ")}.</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-xl font-black">Explore the job graph</h2>
            <p className="mt-1 text-sm text-slate-500">Search across titles, companies, locations and required skills.</p>
            <div className="mt-5 flex gap-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && search()}
                placeholder="Try React, TypeScript, Pune…"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-indigo-500"
              />
              <button onClick={search} className="rounded-xl bg-slate-950 px-5 py-3 font-bold text-white hover:bg-slate-800">
                {searching ? "…" : "Search"}
              </button>
            </div>

            <div className="mt-5 max-h-80 space-y-2 overflow-auto pr-1">
              {jobs.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">No jobs found for that search.</p>
              ) : jobs.map((job) => (
                <button key={job.id} onClick={() => setSelected(job)} className="w-full rounded-xl border border-slate-100 p-4 text-left hover:bg-slate-50">
                  <div className="flex justify-between gap-3">
                    <span className="font-bold">{job.title}</span>
                    <span className="text-xs text-slate-400">{job.location}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{job.company} · {job.skills.length} skills</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" onClick={() => setSelected(null)}>
          <div className="card w-full max-w-2xl p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-indigo-600">{selected.company}</p>
                <h2 className="mt-1 text-2xl font-black">{selected.title}</h2>
                <p className="mt-2 text-sm text-slate-500">{selected.location} · {selected.level} · {selected.industry}</p>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-full bg-slate-100 px-3 py-2 text-sm font-bold">Close</button>
            </div>
            <div className="mt-7">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Required skills</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {selected.skills.map((skill) => (
                  <span key={skill.name} className="pill">
                    {skill.name} · {skill.level}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-7 rounded-2xl bg-indigo-50 p-5 text-sm leading-6 text-indigo-900">
              This detail view is backed by a graph lookup: <strong>Job → Company</strong> and <strong>Job → Skill</strong> relationships are returned together.
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
