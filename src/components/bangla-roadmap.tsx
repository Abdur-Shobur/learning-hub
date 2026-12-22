"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
} from "react";
import type { BanglaCourse, RoadmapNode, RoadmapPart } from "@/content/load-bangla";
import { cx } from "@/lib/cx";

/* ------------------------------------------------------------------ */
/* persistence (localStorage, shared across tabs, SSR-safe)            */
/* ------------------------------------------------------------------ */

/** Default key = the standalone Bangla HTML's, so old backup files restore here. */
const DEFAULT_KEY = "bn-govt-roadmap-v1";
const SAVE_ERROR = "সেভ করা যায়নি — ব্রাউজারের স্টোরেজ বন্ধ থাকতে পারে";

type Saved = {
  /** checked leaf ids */
  c: Record<string, 1>;
  /** notes per module */
  n: Record<string, string>;
  /** opened modules */
  o: Record<string, 1>;
  /** theme */
  t?: "dark" | "light";
};

let onSaveError: (() => void) | null = null;

type Store = {
  read: () => string;
  subscribe: (listener: () => void) => () => void;
  /** Read → mutate → write. Returns false if the browser refused to persist. */
  mutate: (fn: (state: Saved) => void) => boolean;
  saveNote: (id: string, text: string) => void;
};

const stores = new Map<string, Store>();

/** One localStorage-backed store per key (shared across tabs, SSR-safe). */
function getStore(key: string): Store {
  const existing = stores.get(key);
  if (existing) return existing;

  let memory: string | null = null;
  const listeners = new Set<() => void>();

  const read = () => {
    if (memory !== null) return memory;
    try {
      return window.localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  };

  const write = (raw: string) => {
    let ok = true;
    try {
      window.localStorage.setItem(key, raw);
      memory = null;
    } catch {
      // Private mode / quota: keep working in memory for this session.
      memory = raw;
      ok = false;
    }
    listeners.forEach((listener) => listener());
    return ok;
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) {
        memory = null;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const mutate = (fn: (state: Saved) => void) => {
    const state = parseSaved(read());
    fn(state);
    return write(JSON.stringify(state));
  };

  const saveNote = (id: string, text: string) => {
    const ok = mutate((state) => {
      if (text) state.n[id] = text;
      else delete state.n[id];
    });
    if (!ok) onSaveError?.();
  };

  const store = { read, subscribe, mutate, saveNote };
  stores.set(key, store);
  return store;
}

const getServerSnapshot = () => "";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseSaved(raw: string): Saved {
  const out: Saved = { c: {}, n: {}, o: {} };
  if (!raw) return out;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data)) return out;
    if (isRecord(data.c)) for (const [key, value] of Object.entries(data.c)) if (value) out.c[key] = 1;
    if (isRecord(data.o)) for (const [key, value] of Object.entries(data.o)) if (value) out.o[key] = 1;
    if (isRecord(data.n)) {
      for (const [key, value] of Object.entries(data.n)) {
        if (typeof value === "string" && value) out.n[key] = value;
      }
    }
    if (data.t === "dark" || data.t === "light") out.t = data.t;
  } catch {
    /* corrupted storage → start fresh */
  }
  return out;
}

const noopSubscribe = () => () => {};

/* ------------------------------------------------------------------ */
/* pure helpers                                                        */
/* ------------------------------------------------------------------ */

type Pair = [done: number, total: number];

type Stats = {
  nodes: Map<string, Pair>;
  mods: Map<string, Pair>;
  parts: Pair[];
  all: Pair;
};

const bn = (value: number) => String(value).replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)]);
const pct = (done: number, total: number) => (total ? Math.round((done * 100) / total) : 0);

function setAll(c: Record<string, 1>, nodes: RoadmapNode[], value: boolean) {
  for (const node of nodes) {
    if (node.kids.length) setAll(c, node.kids, value);
    else if (value) c[node.id] = 1;
    else delete c[node.id];
  }
}

function computeStats(parts: RoadmapPart[], c: Record<string, 1>): Stats {
  const nodes = new Map<string, Pair>();
  const mods = new Map<string, Pair>();

  const walk = (node: RoadmapNode): Pair => {
    let result: Pair;
    if (!node.kids.length) {
      result = [c[node.id] ? 1 : 0, 1];
    } else {
      result = [0, 0];
      for (const kid of node.kids) {
        const [done, total] = walk(kid);
        result[0] += done;
        result[1] += total;
      }
    }
    nodes.set(node.id, result);
    return result;
  };

  const partPairs: Pair[] = [];
  const all: Pair = [0, 0];
  for (const part of parts) {
    const partPair: Pair = [0, 0];
    for (const mod of part.mods) {
      const modPair: Pair = [0, 0];
      for (const item of mod.items) {
        const [done, total] = walk(item);
        modPair[0] += done;
        modPair[1] += total;
      }
      mods.set(mod.id, modPair);
      partPair[0] += modPair[0];
      partPair[1] += modPair[1];
    }
    partPairs.push(partPair);
    all[0] += partPair[0];
    all[1] += partPair[1];
  }
  return { nodes, mods, parts: partPairs, all };
}

type Visibility = {
  shown: Set<string>;
  hits: Set<string>;
  partShown: boolean[];
  anyShown: boolean;
};

/** `query` must already be trimmed + lower-cased. */
function computeVisibility(parts: RoadmapPart[], query: string, pendingOnly: boolean, stats: Stats): Visibility {
  const shown = new Set<string>();
  const hits = new Set<string>();

  const visit = (node: RoadmapNode, ancestorHit: boolean): boolean => {
    const hit = !!query && node.text.toLowerCase().includes(query);
    let show = !query || hit || ancestorHit;
    let childShown = false;
    for (const kid of node.kids) {
      if (visit(kid, ancestorHit || hit)) childShown = true;
    }
    show = show || childShown;
    const pair = stats.nodes.get(node.id);
    if (pendingOnly && pair && pair[0] === pair[1]) show = false;
    if (show) shown.add(node.id);
    if (hit) hits.add(node.id);
    return show;
  };

  let anyShown = false;
  const partShown = parts.map((part) => {
    let any = false;
    for (const mod of part.mods) {
      const titleHit = !!query && mod.title.toLowerCase().includes(query);
      let itemShown = false;
      for (const item of mod.items) {
        if (visit(item, titleHit)) itemShown = true;
      }
      const pair = stats.mods.get(mod.id);
      const complete = !!pair && pair[0] === pair[1];
      if ((itemShown || titleHit) && !(pendingOnly && complete)) {
        shown.add(mod.id);
        any = true;
      }
    }
    if (any) anyShown = true;
    return any;
  });

  return { shown, hits, partShown, anyShown };
}

/* ------------------------------------------------------------------ */
/* small components                                                    */
/* ------------------------------------------------------------------ */

function Check({
  checked,
  indeterminate,
  onChange,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: (checked: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate, checked]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
    />
  );
}

function TreeNode({
  node,
  stats,
  vis,
  onToggle,
}: {
  node: RoadmapNode;
  stats: Stats;
  vis: Visibility | null;
  onToggle: (node: RoadmapNode, checked: boolean) => void;
}) {
  const [done, total] = stats.nodes.get(node.id) ?? [0, 1];
  const isDone = total > 0 && done === total;
  const parent = node.kids.length > 0;
  return (
    <li
      className={cx(
        parent && "parent",
        isDone && "done",
        vis?.hits.has(node.id) && "hit",
        vis && !vis.shown.has(node.id) && "is-hidden",
      )}
    >
      <label>
        <Check
          checked={isDone}
          indeterminate={parent && done > 0 && done < total}
          onChange={(checked) => onToggle(node, checked)}
        />
        <span>{node.text}</span>
      </label>
      {parent ? (
        <ul>
          {node.kids.map((kid) => (
            <TreeNode key={kid.id} node={kid} stats={stats} vis={vis} onToggle={onToggle} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function Notes({ id, initial, onSave }: { id: string; initial: string; onSave: (id: string, text: string) => void }) {
  const [text, setText] = useState(initial);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<string | null>(null);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    if (pending.current === null) return;
    const value = pending.current;
    pending.current = null;
    onSave(id, value);
  }, [id, onSave]);

  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  const onChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const value = event.target.value;
    setText(value);
    pending.current = value;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 400);
  };

  return (
    <div className="notes">
      <label htmlFor={`note-${id}`}>আমার নোট</label>
      <textarea
        id={`note-${id}`}
        value={text}
        onChange={onChange}
        onBlur={flush}
        placeholder="এই অধ্যায়ের গুরুত্বপূর্ণ পয়েন্ট, দুর্বল জায়গা, পরে আবার দেখতে হবে এমন কিছু…"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* main view                                                           */
/* ------------------------------------------------------------------ */

export function BanglaRoadmap({
  course,
  fontClass,
  storageKey = DEFAULT_KEY,
  exportName = "bangla-roadmap-progress",
}: {
  course: BanglaCourse;
  fontClass: string;
  /** localStorage key; each roadmap keeps its own progress. */
  storageKey?: string;
  /** Backup file name prefix. */
  exportName?: string;
}) {
  const { parts } = course;
  const store = getStore(storageKey);
  const { read: readRaw, mutate } = store;
  const raw = useSyncExternalStore(store.subscribe, readRaw, getServerSnapshot);
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const state = useMemo(() => parseSaved(raw), [raw]);
  const dark = state.t === "dark";

  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [pendingOnly, setPendingOnly] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [toast, setToast] = useState({ message: "", on: false });

  const searchTimer = useRef<number | undefined>(undefined);
  const toastTimer = useRef<number | undefined>(undefined);
  const fileRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((message: string) => {
    setToast({ message, on: true });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast((current) => ({ ...current, on: false })), 2200);
  }, []);

  const commit = useCallback(
    (fn: (state: Saved) => void) => {
      if (!mutate(fn)) showToast(SAVE_ERROR);
    },
    [showToast, mutate],
  );

  useEffect(() => {
    onSaveError = () => showToast(SAVE_ERROR);
    return () => {
      onSaveError = null;
      window.clearTimeout(searchTimer.current);
      window.clearTimeout(toastTimer.current);
    };
  }, [showToast]);

  const allMods = useMemo(() => parts.flatMap((part) => part.mods), [parts]);

  // Deep link (#module-id): open that chapter after the saved state is available.
  useEffect(() => {
    if (!hydrated) return;
    let id = "";
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    if (!id || !allMods.some((mod) => mod.id === id)) return;
    if (!parseSaved(readRaw()).o[id]) mutate((s) => void (s.o[id] = 1));
    window.requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
  }, [hydrated, allMods, readRaw, mutate]);

  /* ---------- derived ---------- */

  const stats = useMemo(() => computeStats(parts, state.c), [parts, state.c]);
  const filtering = activeQuery !== "" || pendingOnly;
  const vis = useMemo(
    () => (filtering ? computeVisibility(parts, activeQuery, pendingOnly, stats) : null),
    [filtering, parts, activeQuery, pendingOnly, stats],
  );
  const [allDone, allTotal] = stats.all;

  /* ---------- actions ---------- */

  const toggleNode = useCallback(
    (node: RoadmapNode, checked: boolean) => commit((s) => setAll(s.c, [node], checked)),
    [commit],
  );

  const openMatches = useCallback(
    (nextQuery: string, nextPending: boolean) => {
      if (!nextQuery) return;
      const current = parseSaved(readRaw());
      const fresh = computeStats(parts, current.c);
      const result = computeVisibility(parts, nextQuery, nextPending, fresh);
      const ids = allMods.filter((mod) => result.shown.has(mod.id) && !current.o[mod.id]).map((mod) => mod.id);
      if (ids.length) commit((s) => ids.forEach((id) => void (s.o[id] = 1)));
    },
    [parts, allMods, commit, readRaw],
  );

  const onSearch = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setQuery(value);
    window.clearTimeout(searchTimer.current);
    searchTimer.current = window.setTimeout(() => {
      const next = value.trim().toLowerCase();
      setActiveQuery(next);
      openMatches(next, pendingOnly);
    }, 150);
  };

  const onPendingToggle = () => {
    const next = !pendingOnly;
    setPendingOnly(next);
    openMatches(activeQuery, next);
  };

  const onModuleToggle = useCallback(
    (id: string, isOpen: boolean) => {
      if (!!parseSaved(readRaw()).o[id] === isOpen) return;
      commit((s) => {
        if (isOpen) s.o[id] = 1;
        else delete s.o[id];
      });
    },
    [commit, readRaw],
  );

  const setAllOpen = (open: boolean) =>
    commit((s) => {
      for (const mod of allMods) {
        if (open) s.o[mod.id] = 1;
        else delete s.o[mod.id];
      }
    });

  const onReset = () => {
    if (!window.confirm("সব টিক মুছে যাবে (নোট থাকবে)। নিশ্চিত?")) return;
    commit((s) => void (s.c = {}));
    showToast("সব টিক মুছে ফেলা হয়েছে");
  };

  const onExport = () => {
    const blob = new Blob([JSON.stringify(parseSaved(readRaw()), null, 1)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${exportName}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("ব্যাকআপ ফাইল নামানো হয়েছে");
  };

  const onImport = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result);
        const data: unknown = JSON.parse(text);
        if (!isRecord(data) || !isRecord(data.c)) throw new Error("invalid");
        const next = parseSaved(text);
        commit((s) => {
          s.c = next.c;
          s.n = next.n;
          s.o = next.o;
          if (next.t) s.t = next.t;
        });
        setEpoch((value) => value + 1);
        showToast("অগ্রগতি রিস্টোর হয়েছে");
      } catch {
        showToast("ফাইলটি সঠিক ব্যাকআপ নয়");
      }
    };
    reader.onerror = () => showToast("ফাইলটি সঠিক ব্যাকআপ নয়");
    reader.readAsText(file);
    input.value = "";
  };

  const onTheme = () => commit((s) => void (s.t = s.t === "dark" ? "light" : "dark"));

  /* ---------- render ---------- */

  return (
    <div className={cx("bn-roadmap", fontClass)} data-theme={dark ? "dark" : "light"}>
      <header className="top">
        <Link href="/" className="back">
          ← সব কোর্স
        </Link>
        <h1>{course.title}</h1>
        <p className="sub">{course.subtitle}</p>
        <div className="overall">
          <div
            className="bar"
            role="progressbar"
            aria-label="মোট অগ্রগতি"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct(allDone, allTotal)}
          >
            <i style={{ width: `${pct(allDone, allTotal)}%` }} />
          </div>
          <div className="stat">
            মোট {bn(allTotal)}টি টপিকের মধ্যে {bn(allDone)}টি সম্পন্ন · {bn(pct(allDone, allTotal))}%
          </div>
        </div>
      </header>

      <div className="toolbar">
        <div className="in">
          <input
            type="search"
            value={query}
            onChange={onSearch}
            placeholder={course.searchPlaceholder}
            aria-label="টপিক খুঁজুন"
          />
          <button type="button" className="toc-toggle" aria-expanded={tocOpen} onClick={() => setTocOpen((v) => !v)}>
            সূচিপত্র
          </button>
          <button
            type="button"
            className={pendingOnly ? "on" : undefined}
            aria-pressed={pendingOnly}
            title="শুধু যেগুলো এখনো বাকি সেগুলো দেখান"
            onClick={onPendingToggle}
          >
            শুধু বাকি
          </button>
          <button type="button" onClick={() => setAllOpen(true)}>
            সব খুলুন
          </button>
          <button type="button" onClick={() => setAllOpen(false)}>
            সব বন্ধ
          </button>
          <button type="button" title="অগ্রগতি JSON ফাইলে সেভ করুন" onClick={onExport}>
            ব্যাকআপ
          </button>
          <button
            type="button"
            title="আগের ব্যাকআপ ফাইল থেকে অগ্রগতি ফিরিয়ে আনুন"
            onClick={() => fileRef.current?.click()}
          >
            রিস্টোর
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
          <button type="button" onClick={onTheme}>
            {dark ? "লাইট মোড" : "ডার্ক মোড"}
          </button>
          <button type="button" title="সব টিক মুছে ফেলুন" onClick={onReset}>
            রিসেট
          </button>
        </div>
      </div>

      <div className="layout">
        <aside className={cx("toc", !tocOpen && "collapsed")} aria-label="সূচিপত্র">
          {parts.map((part) => (
            <div key={part.title}>
              <h3>{part.title}</h3>
              {part.mods.map((mod) => {
                const [done, total] = stats.mods.get(mod.id) ?? [0, 0];
                return (
                  <a
                    key={mod.id}
                    href={`#${mod.id}`}
                    className={cx(done === total && "complete", vis && !vis.shown.has(mod.id) && "is-hidden")}
                    onClick={() => {
                      setTocOpen(false);
                      if (!state.o[mod.id]) commit((s) => void (s.o[mod.id] = 1));
                    }}
                  >
                    <span>
                      {mod.title}
                      {mod.week ? (
                        <>
                          <br />
                          <small> · {mod.week}</small>
                        </>
                      ) : null}
                    </span>
                    <span className="p">{bn(pct(done, total))}%</span>
                  </a>
                );
              })}
            </div>
          ))}
        </aside>

        <main id="content">
          <section className="intro">
            <h2>{course.introTitle}</h2>
            <ul>
              {course.introItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="plan">
              {course.plan.map((card) => (
                <div key={card.title}>
                  <b>{card.title}</b>
                  {card.text}
                </div>
              ))}
            </div>
          </section>

          {!vis && course.extras?.length ? (
            <section className="extras">
              {course.extras.map((extra) => (
                <details key={extra.title} className="mod">
                  <summary>
                    <span className="chev" aria-hidden="true">
                      ▶
                    </span>
                    <span className="mt">{extra.title}</span>
                  </summary>
                  <div className="mbody">
                    {extra.note ? <p className="xnote">{extra.note}</p> : null}
                    <div className="plan">
                      {extra.cards.map((card) => (
                        <div key={card.title}>
                          <b>{card.title}</b>
                          {card.text}
                        </div>
                      ))}
                    </div>
                  </div>
                </details>
              ))}
            </section>
          ) : null}

          {vis && !vis.anyShown ? (
            <p className="empty">
              {activeQuery ? `“${query.trim()}” — কোনো টপিক পাওয়া যায়নি।` : "সব টপিক সম্পন্ন — বাকি নেই! 🎉"}
            </p>
          ) : null}

          <div id="parts">
            {parts.map((part, partIndex) => {
              const [partDone, partTotal] = stats.parts[partIndex];
              return (
                <section key={part.title} className="part">
                  <div className={cx(vis && !vis.partShown[partIndex] && "is-hidden")}>
                    <h2>{part.title}</h2>
                    <div className="pbar">
                      <div className="bar">
                        <i style={{ width: `${pct(partDone, partTotal)}%` }} />
                      </div>
                      <span>
                        {bn(partDone)} / {bn(partTotal)} সম্পন্ন · {bn(pct(partDone, partTotal))}%
                      </span>
                    </div>
                  </div>

                  {part.mods.map((mod) => {
                    const [done, total] = stats.mods.get(mod.id) ?? [0, 0];
                    const percent = pct(done, total);
                    return (
                      <details
                        key={mod.id}
                        id={mod.id}
                        className={cx("mod", done === total && "complete", vis && !vis.shown.has(mod.id) && "is-hidden")}
                        open={!!state.o[mod.id]}
                        onToggle={(event) => onModuleToggle(mod.id, event.currentTarget.open)}
                      >
                        <summary>
                          <span className="chev" aria-hidden="true">
                            ▶
                          </span>
                          <span className="mt">
                            {mod.title}
                            {mod.week ? <span className="wk">{mod.week}</span> : null}
                          </span>
                          <span className="mini" aria-hidden="true">
                            <i style={{ width: `${percent}%` }} />
                          </span>
                          <span className="pct">
                            {bn(done)}/{bn(total)}
                          </span>
                        </summary>
                        <div className="mbody">
                          <div className="mtools">
                            <button type="button" onClick={() => commit((s) => setAll(s.c, mod.items, true))}>
                              এই অধ্যায় সম্পূর্ণ
                            </button>
                            <button type="button" onClick={() => commit((s) => setAll(s.c, mod.items, false))}>
                              টিক মুছুন
                            </button>
                          </div>
                          <ul className="tree">
                            {mod.items.map((item) => (
                              <TreeNode key={item.id} node={item} stats={stats} vis={vis} onToggle={toggleNode} />
                            ))}
                          </ul>
                          <Notes key={`${hydrated}-${epoch}`} id={mod.id} initial={state.n[mod.id] ?? ""} onSave={store.saveNote} />
                        </div>
                      </details>
                    );
                  })}
                </section>
              );
            })}
          </div>
        </main>
      </div>

      <footer>{course.footer}</footer>
      <div className={cx("toast", toast.on && "show")} role="status" aria-live="polite">
        {toast.message}
      </div>
    </div>
  );
}
