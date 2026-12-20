"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { da } from "date-fns/locale";
import { Calendar, Download, Trash2, Upload } from "lucide-react";
import { WORKSHOP_CONFIG } from "@/lib/config";
import { CreateCourseForm } from "@/components/admin/create-course-form";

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

  const handleImportCsv = async (file: File) => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const csv = await file.text();
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke importere");
        return;
      }
      setMessage(`${data.imported} kursus/kurser importeret fra CSV-fil.`);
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
            tidsrum. Kursusnavnet fra CSV-filen vises i kalenderen. Download skabelonen, ret
            titel, dato og tider i Excel eller Numbers, og importer filen.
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
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleImportCsv(file);
          }}
        />
        <a
          href="/kursus-skabelon.csv"
          download="kursus-skabelon.csv"
          className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-sm text-stone-700 hover:bg-stone-50"
        >
          <Download className="h-4 w-4" />
          Download CSV-skabelon
        </a>
        <button
          type="button"
          disabled={saving}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          Importer CSV-fil
        </button>
      </div>
      <p className="mb-6 text-xs leading-relaxed text-stone-500">
        Hver række er ét kursus. Udfyld{" "}
        <span className="font-medium text-stone-700">Titel</span>,{" "}
        <span className="font-medium text-stone-700">Dato</span> (fx 12-01-2027),{" "}
        <span className="font-medium text-stone-700">Start</span> og{" "}
        <span className="font-medium text-stone-700">Slut</span> (fx 16:00 og 20:00). Tiderne er
        dansk tid. Slet eksempelrækkerne, før du importerer rigtige kurser.
      </p>

      <div className="mb-8 rounded-xl bg-stone-50 p-4">
        <h3 className="mb-4 text-sm font-semibold text-stone-900">Nyt kursus</h3>
        <CreateCourseForm
          onSuccess={async () => {
            setMessage("Kursus oprettet.");
            await loadCourses();
          }}
        />
      </div>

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
