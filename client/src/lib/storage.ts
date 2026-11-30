import { useCallback, useEffect, useMemo, useState } from "react";
import type { BrewKind, BrewLog, Coffee } from "./types";
import { builtInCoffees } from "./coffees";
import { defaultGearIds, resolveGear, type GearIds } from "./equipment";

const KEYS = {
  coffees: "brew.coffees.v1",
  logs: "brew.logs.v1",
  selection: "brew.selection.v1",
  gear: "brew.gear.v1",
} as const;

const CHANGE_EVENT = "brew-storage-change";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the app still works, it just won't remember.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Re-renders whenever app storage changes, in this tab or another. */
function useStorageVersion() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(CHANGE_EVENT, bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener(CHANGE_EVENT, bump);
      window.removeEventListener("storage", bump);
    };
  }, []);
  return version;
}

export function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// ---- Coffees -------------------------------------------------------------

export function useCoffees() {
  const version = useStorageVersion();
  const [userCoffees, setUserCoffees] = useState<Coffee[]>(() => read(KEYS.coffees, []));
  useEffect(() => setUserCoffees(read(KEYS.coffees, [])), [version]);

  const saveCoffee = useCallback((coffee: Coffee) => {
    const current = read<Coffee[]>(KEYS.coffees, []);
    const exists = current.some((c) => c.id === coffee.id);
    write(KEYS.coffees, exists ? current.map((c) => (c.id === coffee.id ? coffee : c)) : [...current, coffee]);
  }, []);

  const deleteCoffee = useCallback((id: string) => {
    write(KEYS.coffees, read<Coffee[]>(KEYS.coffees, []).filter((c) => c.id !== id));
  }, []);

  return { coffees: [...builtInCoffees, ...userCoffees], saveCoffee, deleteCoffee };
}

// ---- Brew log ------------------------------------------------------------

export function useBrewLogs() {
  const version = useStorageVersion();
  const [logs, setLogs] = useState<BrewLog[]>(() => read(KEYS.logs, []));
  useEffect(() => setLogs(read(KEYS.logs, [])), [version]);

  const addLog = useCallback((log: BrewLog) => {
    write(KEYS.logs, [log, ...read<BrewLog[]>(KEYS.logs, [])]);
  }, []);

  const deleteLog = useCallback((id: string) => {
    write(KEYS.logs, read<BrewLog[]>(KEYS.logs, []).filter((l) => l.id !== id));
  }, []);

  return { logs, addLog, deleteLog };
}

// ---- Last selection --------------------------------------------------------

export interface Selection {
  coffeeId: string | null;
  kind: BrewKind;
}

export function loadSelection(): Selection {
  return read<Selection>(KEYS.selection, { coffeeId: builtInCoffees[0]?.id ?? null, kind: "pourover" });
}

export function saveSelection(selection: Selection) {
  try {
    localStorage.setItem(KEYS.selection, JSON.stringify(selection));
  } catch {
    // Not critical.
  }
}

// ---- Equipment -----------------------------------------------------------

export function useGear() {
  const version = useStorageVersion();
  const [ids, setIds] = useState<GearIds>(() => ({ ...defaultGearIds, ...read<Partial<GearIds>>(KEYS.gear, {}) }));
  useEffect(() => setIds({ ...defaultGearIds, ...read<Partial<GearIds>>(KEYS.gear, {}) }), [version]);

  const setGear = useCallback((change: Partial<GearIds>) => {
    write(KEYS.gear, { ...defaultGearIds, ...read<Partial<GearIds>>(KEYS.gear, {}), ...change });
  }, []);

  const gear = useMemo(() => resolveGear(ids), [ids.grinderId, ids.machineId]);
  return { ids, gear, setGear };
}
