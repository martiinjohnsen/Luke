"use client";
import { useLayoutEffect, useState } from "react";
import { Icon } from "./icons";

/**
 * Sorteringsvalg som huskes (10. des. 2026): det man valgte sist står der neste gang (lagret i nettleseren, som lys/mørk
 * modus). Hver liste har sin egen nøkkel. Ukjente lagrede verdier ignoreres.
 */
export function useRememberedSort<T extends string>(place: string, fallback: T, allowed: readonly T[]): [T, (value: T) => void] {
  const key = `luke:sort:${place}`;
  const [value, setValue] = useState<T>(fallback);
  useLayoutEffect(() => {
    try { const saved = localStorage.getItem(key) as T | null; if (saved && allowed.includes(saved)) setValue(saved); } catch {}
  }, [key]);
  const choose = (next: T) => { setValue(next); try { localStorage.setItem(key, next); } catch {} };
  return [value, choose];
}

export type ListSort = "name" | "recent";

/** Søkefelt og sortering (Navn A–Å / Sist endret) over en liste med personer. */
export function ListTools({ search, onSearch, sort, onSort, label, first = "name", extra, recentLabel = "Sist endret" }: {
  search: string;
  onSearch: (value: string) => void;
  sort: ListSort;
  onSort: (value: ListSort) => void;
  label: string;
  first?: ListSort;
  /** Et ekstra valg øverst i sorteringen (f.eks. «Plassering»). */
  extra?: { value: string; label: string };
  /** Navnet på «sist»-sorteringen (f.eks. «Sist brukt»). */
  recentLabel?: string;
}) {
  const options: { value: ListSort; label: string }[] = [{ value: "name", label: "Navn A–Å" }, { value: "recent", label: recentLabel }];
  if (first === "recent") options.reverse();
  if (extra) options.unshift(extra as { value: ListSort; label: string });
  return (
    <div className="list-tools">
      <div className="search-field">
        <Icon name="search" size={16} />
        <input type="search" aria-label={label} placeholder={label} value={search} autoComplete="off" spellCheck={false} onChange={(event) => onSearch(event.target.value)} />
        {search && <button type="button" className="icon-button" aria-label="Tøm søk" onClick={() => onSearch("")}><Icon name="close" size={14} /></button>}
      </div>
      <div className="sort-control">
        <select aria-label="Sorter" value={sort} onChange={(event) => onSort(event.target.value as ListSort)}>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <Icon name="chevron" size={15} />
      </div>
    </div>
  );
}

/** Treff på navn (og e-post), uten forskjell på store og små bokstaver. */
export function matchesSearch(search: string, ...fields: (string | null | undefined)[]) {
  const query = search.trim().toLocaleLowerCase("nb");
  return !query || fields.some((field) => field?.toLocaleLowerCase("nb").includes(query));
}
