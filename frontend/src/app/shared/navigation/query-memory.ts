import { DestroyRef, Injectable, WritableSignal, effect, inject, untracked } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** Criteria only, scoped to the current authenticated session. Never stores API results. */
@Injectable({ providedIn: 'root' })
export class QueryMemory {
  private readonly entries = new Map<string, unknown>();
  private epoch = 0;
  get generation(): number {
    return this.epoch;
  }
  read<T>(key: string): T | undefined {
    const value = this.entries.get(key);
    return value === undefined ? undefined : (structuredClone(value) as T);
  }
  write(key: string, value: unknown, generation: number): void {
    if (generation === this.epoch) this.entries.set(key, structuredClone(value));
  }
  clear(): void {
    this.entries.clear();
    this.epoch++;
  }
}

/** Saves on destruction so navigation through links, forms and browser history is identical. */
export function retainQuery<T extends object>(
  key: string | (() => string),
  fields: { [K in keyof T]: WritableSignal<T[K]> },
): void {
  const memory = inject(QueryMemory);
  const generation = memory.generation;
  let activeKey: string;
  const restore = (name: string) => {
    activeKey = name;
    const saved = memory.read<Partial<T>>(name);
    if (saved)
      for (const field of Object.keys(fields) as (keyof T)[]) {
        if (Object.hasOwn(saved, field)) fields[field].set(saved[field] as T[keyof T]);
      }
  };
  if (typeof key === 'string') restore(key);
  else
    effect(() => {
      const name = key();
      untracked(() => restore(name));
    });
  inject(DestroyRef).onDestroy(() => {
    if (activeKey)
      memory.write(
        activeKey,
        Object.fromEntries(
          Object.entries(fields).map(([name, value]) => [name, (value as () => unknown)()]),
        ),
        generation,
      );
  });
}

export function retainForm(key: string | (() => string), form: AbstractControl): void {
  const memory = inject(QueryMemory);
  const generation = memory.generation;
  let activeKey: string;
  const restore = (name: string) => {
    activeKey = name;
    const saved = memory.read<object>(name);
    if (saved) form.patchValue(saved, { emitEvent: false });
  };
  if (typeof key === 'string') restore(key);
  else
    effect(() => {
      const name = key();
      untracked(() => restore(name));
    });
  inject(DestroyRef).onDestroy(() => {
    if (activeKey) memory.write(activeKey, form.getRawValue(), generation);
  });
}

/** Wait for fresh data before clamping, so an empty loading placeholder cannot reset a page. */
export function keepValidPage(
  page: WritableSignal<number>,
  total: () => number,
  busy: () => boolean,
  size = 10,
): void {
  effect(() => {
    if (busy()) return;
    const last = Math.max(1, Math.ceil(total() / size));
    if (page() > last) page.set(last);
  });
}

export function keepServerPage(
  current: () => number,
  result: () => { totalPaginas: number } | null,
  busy: () => boolean,
  change: (page: number) => void,
): void {
  effect(() => {
    const value = result();
    if (!value || busy()) return;
    const last = Math.max(1, value.totalPaginas);
    if (current() > last) change(last);
  });
}
