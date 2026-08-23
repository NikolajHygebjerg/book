"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { WORKSHOP_CONFIG } from "@/lib/config";

type CreateCourseFormProps = {
  onSuccess?: () => void | Promise<void>;
  onCancel?: () => void;
  showCancel?: boolean;
  className?: string;
};

export function CreateCourseForm({
  onSuccess,
  onCancel,
  showCancel = false,
  className = "",
}: CreateCourseFormProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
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
      setTitle("");
      setStartTime("");
      setEndTime("");
      await onSuccess?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleCreate} className={`space-y-4 ${className}`}>
      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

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
            step={3600}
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
            step={3600}
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Opret kursus
        </button>
        {showCancel && onCancel && (
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="rounded-xl border border-stone-200 px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            Annuller
          </button>
        )}
      </div>
    </form>
  );
}
