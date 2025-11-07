import { useEffect, useMemo, useState } from "react";
import { Pie, PieChart, Cell, ResponsiveContainer } from "recharts";
import { supabase } from "../utils/supabase";
import { Input } from "./ui/Input";

type Segment = { name: string; value: number;ty:string };
type OuterSegment = { name: string; value: number; group: string; ty: string };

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
  { name: "Customer Hostility", value: 20, ty:"inner"  },
  { name: "Caller Identification", value: 40, ty:"inner" },
  { name: "Unsupported Language", value: 40, ty:"inner" },
];

const defaultOuter: OuterSegment[] = [
  { name: "Verbal Aggression", value: 20, group: "Customer Hostility", ty:"outer" },
  { name: "Assistant didn't speack French", value: 30, group: "Unsupported Language", ty:"outer"  },
  { name: "Assistant didn't speack Spanish", value: 10, group: "Unsupported Language", ty:"outer"  },
  { name: "Incorrect caller identity", value: 25, group: "Caller Identification", ty:"outer"  },
  { name: "User refused to confirm identity", value: 15, group: "Caller Identification", ty:"outer"  },
];

/* Conservative email validation */
function isValidEmail(input: string): boolean {
  const e = input.trim();
  if (!e || e.includes(" ")) return false;
  const basic = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!basic.test(e)) return false;
  const [, domain] = e.split("@");
  if (!domain || domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) return false;
  return true;
}

/* Deterministic color per group name */
function colorForKey(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  const hue = hash % 360;
  return `hsl(${hue}deg 60% 50%)`;
}

/* Geometry helper */
function polarPoint(cx: number, cy: number, angleDeg: number, radius: number) {
  const RADIAN = Math.PI / 180;
  const a = -angleDeg * RADIAN; // invert for screen coords
  return {
    x: cx + Math.cos(a) * radius,
    y: cy + Math.sin(a) * radius,
  };
}

/* Inner: solid straight leader line, bold label */
function renderInnerOutsideLabel(props: any) {
  const { cx, cy, midAngle, outerRadius, value, name, fill,ty } = props;
  const start = polarPoint(cx, cy, midAngle, outerRadius);
  const end = polarPoint(cx, cy, midAngle, outerRadius + 112); // longer so labels clear the donut
  const isLeft = end.x < cx;
  const textX = end.x + (isLeft ? -10 : 10);
  const textY = end.y;

  return (
    <g>
      <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke={fill} strokeWidth={ty==="inner"?5:1} />
      <text
        x={textX}
        y={textY}
        textAnchor={isLeft ? "end" : "start"}
        dominantBaseline="middle"
        fontSize={ty==="inner"?16:12}
        fontWeight={ty==="inner"?800:400}
        fill={ty==="inner"?"#FFFFFF":"#c72222"}
      >
        {name}
      </text>
    </g>
  );
}

/* --- Component --- */
export default function TwoLevelPieChart({ isAnimationActive = true }: { isAnimationActive?: boolean }) {
  const [email, setEmail] = useState<string>("");
  const [emailError, setEmailError] = useState<string | null>(null);

  const [localSegments, setLocalSegments] = useState<Segment[]>(defaultData);
  const [outerSegments, setOuterSegments] = useState<OuterSegment[]>(defaultOuter);

  const [savedSegments, setSavedSegments] = useState<Segment[] | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const groupColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const seg of localSegments) map.set(seg.name, colorForKey(seg.name));
    return map;
  }, [localSegments]);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    const trimmed = value.trim();
    if (!trimmed) {
      setEmailError(null);
    } else if (!isValidEmail(trimmed)) {
      setEmailError("Please enter a valid email address (e.g., name@example.com).");
    } else {
      setEmailError(null);
    }
  };

  useEffect(() => {
    const run = async () => {
      setErrorMsg(null);
      setInfoMsg(null);
      const trimmed = email.trim();
      if (!trimmed || emailError) {
        setSavedSegments(null);
        return;
      }
      setLoading(true);
      const { data, error } = await fetchByEmail(trimmed);
      setLoading(false);

      if (error) {
        setErrorMsg(`Failed to fetch saved preferences: ${error.message}`);
        setSavedSegments(null);
        return;
      }

      const row = data && data.length > 0 ? data[0] : null;
      if (row && Array.isArray(row.sad_path_segments)) {
        setSavedSegments(row.sad_path_segments);
        setLocalSegments(row.sad_path_segments);
        setInfoMsg("Loaded saved values for this email.");
      } else {
        setSavedSegments([]);
        setInfoMsg("No saved values found. You can create new ones.");
      }
    };
    run();
  }, [email, emailError]);

  const isKnownEmail = useMemo(() => savedSegments !== null && savedSegments.length > 0, [savedSegments]);

  const handleSegmentChange = (idx: number, nextValue: number) => {
    setLocalSegments((prev) => {
      const next = [...prev];
      next[idx] = { name: next[idx].name, value: nextValue, ty:next[idx].ty };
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
        setEmailError("Email is required.");
        setSubmitting(false);
        return;
      }
      if (!isValidEmail(cleanEmail)) {
        setEmailError("Please enter a valid email address (e.g., name@example.com).");
        setSubmitting(false);
        return;
      }

      if (isKnownEmail && savedSegments) {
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
        const { error } = await updatePrefByEmail(cleanEmail, localSegments);
        if (error) setErrorMsg(`Update failed: ${error.message}`);
        else {
          setSavedSegments(localSegments);
          setInfoMsg("Preferences updated successfully.");
        }
      } else {
        const payload: ChartPrefRow = {
          email: cleanEmail,
          sad_path_segments: localSegments,
          updated_at: new Date().toISOString(),
        };
        const { error } = await insertPref(payload);
        if (error) setErrorMsg(`Insert failed: ${error.message}`);
        else {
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

  const isSubmitDisabled = submitting || email.trim().length === 0 || !!emailError;

  return (
    <>
      <div className="relative w-full py-10" >
        <ResponsiveContainer width="100%" height={880}>
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            {/* Inner ring: custom solid labels */}
            <Pie
              data={localSegments}
              dataKey="value"
              cx="50%"
              cy="50%"
              innerRadius="20%"
              outerRadius="55%"
              isAnimationActive={isAnimationActive}
              label={renderInnerOutsideLabel}
              labelLine={true}
            >
              {localSegments.map((seg) => (
                <Cell key={`inner-${seg.name}`} fill={groupColorMap.get(seg.name) ?? "#8884d8"} />
              ))}
            </Pie>

            {/* Outer ring: Recharts-built labels */}
            <Pie
              data={outerSegments}
              dataKey="value"
              cx="50%"
              cy="50%"
              innerRadius="55%"
              outerRadius="80%"
              isAnimationActive={isAnimationActive}
              label={renderInnerOutsideLabel}
              labelLine={true}
            >
              {outerSegments.map((seg) => (
                <Cell key={`outer-${seg.name}`} fill={groupColorMap.get(seg.group) ?? "#82ca9d"} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="z-20 mt-2 w-full p-4 flex flex-col gap-3 rounded-lg bg-gray-200">
        <div className="flex items-center gap-2">
          <Input
            type="email"
            placeholder="Email to load/update pie values"
            value={email}
            onChange={(e) => handleEmailChange(e.target.value)}
            aria-invalid={!!emailError}
          />
          {loading && <span className="text-sm text-gray-600">Loading…</span>}
        </div>

        {emailError && <div className="text-red-600 text-xs mt-1">{emailError}</div>}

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
              <div className="text-sm text-gray-700">We’ll create a new record when you click Submit.</div>
            )}
          </div>
        )}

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

        {errorMsg && <div className="text-red-600 text-sm">{errorMsg}</div>}
        {infoMsg && <div className="text-green-700 text-sm">{infoMsg}</div>}

        <div className="flex items-center gap-3 mt-2">
          <button
            className="border-2 bg-green-300 px-6 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isSubmitDisabled}
            onClick={submit}
          >
            {submitting ? "Submitting…" : "Submit"}
          </button>
          <button
            className="border px-4 py-2 rounded-lg bg-white"
            onClick={() => {
              if (isKnownEmail && savedSegments) {
                setLocalSegments(savedSegments);
              } else {
                setLocalSegments(defaultData);
              }
              setOuterSegments(defaultOuter);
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
