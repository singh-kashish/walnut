// components/TwoLevelPieChart.tsx
import React, { useEffect, useMemo, useState } from "react";
import { Pie, PieChart } from "recharts";
import { supabase } from "../utils/supabase";
import { Input } from "./ui/Input";

type Segment = { name: string; value: number };
type ChartPrefRow = {
  email: string;
  sad_path_segments: Segment[];
  updated_at?: string;
  id?: string;
};

async function fetchByEmail(email: string) {
  const { data, error } = await supabase
    .from("ChartPreferences")
    .select("*")
    .eq("email", email)
    .limit(1);
  return { data: (data as ChartPrefRow[] | null) ?? null, error };
}

async function insertPref(payload: ChartPrefRow) {
  const { data, error } = await supabase.from("ChartPreferences").insert(payload).select();
  return { data, error };
}

async function updatePrefByEmail(email: string, sad_path_segments: Segment[]) {
  const { data, error } = await supabase
    .from("ChartPreferences")
    .update({ sad_path_segments, updated_at: new Date().toISOString() })
    .eq("email", email)
    .select();
  return { data, error };
}

const defaultData: Segment[] = [
  { name: "Verbal Aggression", value: 400 },
  { name: "Group B", value: 300 },
  { name: "Group C", value: 300 },
  { name: "Group D", value: 200 },
];

const data02: Segment[] = [
  { name: "A1", value: 100 },
  { name: "A2", value: 300 },
  { name: "B1", value: 100 },
  { name: "B2", value: 80 },
  { name: "B3", value: 40 },
  { name: "B4", value: 30 },
  { name: "B5", value: 50 },
  { name: "C1", value: 100 },
  { name: "C2", value: 200 },
  { name: "D1", value: 150 },
  { name: "D2", value: 50 },
];

export default function TwoLevelPieChart({ isAnimationActive = true }: { isAnimationActive?: boolean }) {
  const [email, setEmail] = useState<string>("");
  const [localSegments, setLocalSegments] = useState<Segment[]>(defaultData);
  const [savedSegments, setSavedSegments] = useState<Segment[] | null>(null); // null = unknown/not fetched yet; [] = no saved row
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Fetch saved preferences when email changes
  useEffect(() => {
    const run = async () => {
      setErrorMsg(null);
      setInfoMsg(null);
      if (!email || email.trim().length === 0) {
        setSavedSegments(null);
        return;
      }
      setLoading(true);
      const { data, error } = await fetchByEmail(email.trim());
      setLoading(false);

      if (error) {
        setErrorMsg(`Failed to fetch saved preferences: ${error.message}`);
        setSavedSegments(null);
        return;
      }

      const row = data && data.length > 0 ? data[0] : null;
      if (row && Array.isArray(row.sad_path_segments)) {
        setSavedSegments(row.sad_path_segments);
        // Optionally set localSegments to saved on load:
        setLocalSegments(row.sad_path_segments);
        setInfoMsg("Loaded saved values for this email.");
      } else {
        setSavedSegments([]); // explicit: no row exists
        setInfoMsg("No saved values found. You can create new ones.");
        // keep localSegments as-is (defaultData)
      }
    };
    run();
  }, [email]);

  const isKnownEmail = useMemo(() => {
    // known if we fetched and found a row (savedSegments not null and not empty)
    return savedSegments !== null && savedSegments.length > 0;
  }, [savedSegments]);

  const handleSegmentChange = (idx: number, nextValue: number) => {
    setLocalSegments((prev) => {
      const next = [...prev];
      next[idx] = { name: next[idx].name, value: nextValue };
      return next;
    });
  };

  const submit = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const cleanEmail = email.trim();
      if (!cleanEmail) {
        setErrorMsg("Please enter a valid email.");
        setSubmitting(false);
        return;
      }

      // If existing row → confirm before updating
      if (isKnownEmail && savedSegments) {
        // Build readable diff message
        const prevList = savedSegments.map((s) => `${s.name}: ${s.value}`).join(", ");
        const nextList = localSegments.map((s) => `${s.name}: ${s.value}`).join(", ");

        const confirmed = window.confirm(
          `We found existing values for ${cleanEmail}.\n\nPrevious: ${prevList}\nNew: ${nextList}\n\nAre you sure you want to update?`
        );
        if (!confirmed) {
          setInfoMsg("Update canceled.");
          setSubmitting(false);
          return;
        }

        const { data, error } = await updatePrefByEmail(cleanEmail, localSegments);
        if (error) {
          setErrorMsg(`Update failed: ${error.message}`);
        } else {
          setSavedSegments(localSegments); // reflect updated saved state
          setInfoMsg("Preferences updated successfully.");
        }
      } else {
        // New row → insert
        const payload: ChartPrefRow = {
          email: cleanEmail,
          sad_path_segments: localSegments,
          updated_at: new Date().toISOString(),
        };
        const { data, error } = await insertPref(payload);
        if (error) {
          // If insert fails due to conflict (edge case), fallback to update
          setErrorMsg(`Insert failed: ${error.message}`);
        } else {
          setSavedSegments(localSegments);
          setInfoMsg("Preferences saved successfully.");
        }
      }
    } catch (e: any) {
      setErrorMsg(`Unexpected error: ${e.message ?? String(e)}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PieChart
        style={{ width: "100%", height: "100%", maxWidth: "500px", maxHeight: "80vh", aspectRatio: 1 }}
        responsive
      >
        <Pie
          data={localSegments}
          dataKey="value"
          cx="50%"
          cy="50%"
          innerRadius="20%"
          fill="#8884d8"
          label
          isAnimationActive={isAnimationActive}
        />
        <Pie
          data={data02}
          dataKey="value"
          cx="50%"
          cy="50%"
          innerRadius="60%"
          outerRadius="80%"
          fill="#82ca9d"
          label
          isAnimationActive={isAnimationActive}
        />
      </PieChart>

      <div className="z-20 bg-amber-50 w-full p-4 flex flex-col gap-3 rounded-lg">
        <div className="flex items-center gap-2">
          <Input
            type="email"
            placeholder="Email to load/update pie values"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {loading && <span className="text-sm text-gray-600">Loading…</span>}
        </div>

        {/* Saved values preview */}
        {savedSegments !== null && (
          <div className="bg-white/60 rounded-md p-3">
            <div className="font-semibold text-sm mb-2">
              {isKnownEmail ? "Current saved values:" : "No saved values for this email"}
            </div>
            {isKnownEmail ? (
              <ul className="text-sm text-gray-700 list-disc pl-5">
                {savedSegments!.map((s) => (
                  <li key={`saved-${s.name}`}>{s.name}: {s.value}</li>
                ))}
              </ul>
            ) : (
              <div className="text-sm text-gray-700">
                We’ll create a new record when you click Submit.
              </div>
            )}
          </div>
        )}

        {/* Editable inputs bound to local state */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {localSegments.map(({ name }, idx) => (
            <div className="flex items-center gap-2" key={`edit-${name}`}>
              <label className="w-48 text-sm">{name}</label>
              <Input
                type="number"
                value={String(localSegments[idx].value)}
                onChange={(e) => {
                  const num = Number(e.target.value);
                  handleSegmentChange(idx, Number.isNaN(num) ? 0 : num);
                }}
              />
            </div>
          ))}
        </div>

        {/* Messages */}
        {errorMsg && <div className="text-red-600 text-sm">{errorMsg}</div>}
        {infoMsg && <div className="text-green-700 text-sm">{infoMsg}</div>}

        {/* Actions */}
        <div className="flex items-center gap-3 mt-2">
          <button
            className="border-2 bg-green-300 px-6 py-2 rounded-lg"
            disabled={submitting || email.trim().length === 0}
            onClick={submit}
          >
            {submitting ? "Submitting…" : "Submit"}
          </button>
          <button
            className="border px-4 py-2 rounded-lg bg-white"
            onClick={() => {
              // Reset local to saved or default
              if (isKnownEmail && savedSegments) {
                setLocalSegments(savedSegments);
              } else {
                setLocalSegments(defaultData);
              }
              setInfoMsg("Values reset.");
              setErrorMsg(null);
            }}
          >
            Reset
          </button>
        </div>
      </div>
    </>
  );
}
