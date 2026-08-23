"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { da } from "date-fns/locale";
import { Calendar, Plus, Trash2, Upload } from "lucide-react";
import { WORKSHOP_CONFIG } from "@/lib/config";

type WorkshopCourse = {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  blocksCapacity: number;
};

export function AdminCoursesPanel() {
  const [courses, setCourses] = useState<WorkshopCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/courses");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke hente kurser");
        return;
      }
      setCourses(data);
    } catch {
      setError("Kunne ikke hente kurser");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          startTime: new Date(startTime).toISOString(),
          endTime: new Date(endTime).toISOString(),
          blocksCapacity: WORKSHOP_CONFIG.maxCapacity,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke oprette kursus");
        return;
      }
      setMessage("Kursus oprettet.");
      setTitle("");
      setStartTime("");
      setEndTime("");
      await loadCourses();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Slet dette kursus?")) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/courses?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Kunne ikke slette");
        return;
      }
      setMessage("Kursus slettet.");
      await loadCourses();
    } finally {
      setSaving(false);
    }
  };

  const handleImportIcs = async (file: File) => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const ics = await file.text();
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ics }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke importere");
        return;
      }
      setMessage(`${data.imported} kursus/kurser importeret fra ICS-fil.`);
      await loadCourses();
    } finally {
      setSaving(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="flex items-start gap-3 mb-4">
        <Calendar className="h-5 w-5 text-brand mt-0.5" />
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Kurser</h2>
          <p className="text-sm text-stone-500 mt-1">
            Kurser blokerer alle {WORKSHOP_CONFIG.maxCapacity} pladser i værkstedet i det angivne
            tidsrum. Opret kurser manuelt eller importer fra en .ics-fil (fx eksporteret fra Google
            Kalender).
          </p>
        </div>
      </div>

      {message && (
        <p className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">{message}</p>
      )}
      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <div className="mb-6 flex flex-wrap gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept=".ics,text/calendar"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleImportIcs(file);
          }}
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          Importer .ics-fil
        </button>
      </div>

      <form onSubmit={handleCreate} className="mb-8 space-y-4 rounded-xl bg-stone-50 p-4">
        <h3 className="text-sm font-semibold text-stone-900">Nyt kursus</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-sm sm:col-span-3">
            <span className="text-stone-600">Titel</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Keramikkursus for begyndere"
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="text-stone-600">Start</span>
            <input
              type="datetime-local"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="text-stone-600">Slut</span>
            <input
              type="datetime-local"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Opret kursus
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-stone-500">Henter kurser…</p>
      ) : courses.length === 0 ? (
        <p className="text-sm text-stone-500">Ingen kurser endnu.</p>
      ) : (
        <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200">
          {courses.map((course) => (
            <li
              key={course.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-stone-900">{course.title}</p>
                <p className="text-stone-500">
                  {format(parseISO(course.startTime), "d. MMM yyyy HH:mm", { locale: da })}
                  {" – "}
                  {format(parseISO(course.endTime), "d. MMM yyyy HH:mm", { locale: da })}
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDelete(course.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-stone-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Slet
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
