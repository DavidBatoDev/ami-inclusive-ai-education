/**
 * Method calls routed through `__m(obj, name, ...args)` by the compiler.
 *
 * User functions become async after compilation, so the array methods that take callbacks need versions
 * that await each callback (otherwise `list.sort((a, b) => a - b)` would compare promises). The editor's
 * array and string helpers that are not native JavaScript methods (removeAt, insertAt, _pickRandom,
 * compare, isEmpty, ...) live here too. Non-array / non-string receivers fall through to the real method.
 */

type Callback = (...args: unknown[]) => unknown;

function fn(cb: unknown, method: string): Callback {
  if (typeof cb !== "function") throw new TypeError(`${String(cb)} is not a function (in ${method})`);
  return cb as Callback;
}

function truthy(v: unknown): boolean {
  return !!v;
}

async function mergeSort(items: unknown[], cmp: Callback): Promise<unknown[]> {
  if (items.length < 2) return items;
  const mid = items.length >> 1;
  const left = await mergeSort(items.slice(0, mid), cmp);
  const right = await mergeSort(items.slice(mid), cmp);
  const out: unknown[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    const r = Number(await cmp(left[i], right[j]));
    if (r > 0) out.push(right[j++]);
    else out.push(left[i++]);
  }
  while (i < left.length) out.push(left[i++]);
  while (j < right.length) out.push(right[j++]);
  return out;
}

type ArrayMethod = (arr: unknown[], args: unknown[]) => unknown;

const ARRAY_METHODS: Record<string, ArrayMethod> = {
  async forEach(arr, [cb, self]) {
    const f = fn(cb, "forEach");
    const len = arr.length;
    for (let i = 0; i < len && i < arr.length; i++) await f.call(self, arr[i], i, arr);
  },
  async map(arr, [cb, self]) {
    const f = fn(cb, "map");
    const out: unknown[] = [];
    const len = arr.length;
    for (let i = 0; i < len; i++) out.push(await f.call(self, arr[i], i, arr));
    return out;
  },
  async filter(arr, [cb, self]) {
    const f = fn(cb, "filter");
    const out: unknown[] = [];
    const len = arr.length;
    for (let i = 0; i < len && i < arr.length; i++) if (truthy(await f.call(self, arr[i], i, arr))) out.push(arr[i]);
    return out;
  },
  async some(arr, [cb, self]) {
    const f = fn(cb, "some");
    for (let i = 0; i < arr.length; i++) if (truthy(await f.call(self, arr[i], i, arr))) return true;
    return false;
  },
  async every(arr, [cb, self]) {
    const f = fn(cb, "every");
    for (let i = 0; i < arr.length; i++) if (!truthy(await f.call(self, arr[i], i, arr))) return false;
    return true;
  },
  async find(arr, [cb, self]) {
    const f = fn(cb, "find");
    for (let i = 0; i < arr.length; i++) if (truthy(await f.call(self, arr[i], i, arr))) return arr[i];
    return undefined;
  },
  async findIndex(arr, [cb, self]) {
    const f = fn(cb, "findIndex");
    for (let i = 0; i < arr.length; i++) if (truthy(await f.call(self, arr[i], i, arr))) return i;
    return -1;
  },
  async flatMap(arr, [cb, self]) {
    const f = fn(cb, "flatMap");
    const out: unknown[] = [];
    for (let i = 0; i < arr.length; i++) {
      const r = await f.call(self, arr[i], i, arr);
      if (Array.isArray(r)) out.push(...r);
      else out.push(r);
    }
    return out;
  },
  async reduce(arr, args) {
    const f = fn(args[0], "reduce");
    let i = 0;
    let acc: unknown;
    if (args.length >= 2) acc = args[1];
    else {
      if (arr.length === 0) throw new TypeError("Reduce of empty array with no initial value");
      acc = arr[0];
      i = 1;
    }
    for (; i < arr.length; i++) acc = await f(acc, arr[i], i, arr);
    return acc;
  },
  async reduceRight(arr, args) {
    const f = fn(args[0], "reduceRight");
    let i = arr.length - 1;
    let acc: unknown;
    if (args.length >= 2) acc = args[1];
    else {
      if (arr.length === 0) throw new TypeError("Reduce of empty array with no initial value");
      acc = arr[i];
      i--;
    }
    for (; i >= 0; i--) acc = await f(acc, arr[i], i, arr);
    return acc;
  },
  sort(arr, [cb]) {
    if (cb === undefined) return arr.sort();
    const f = fn(cb, "sort");
    return mergeSort(arr.slice(), f).then((sorted) => {
      for (let i = 0; i < sorted.length; i++) arr[i] = sorted[i];
      return arr;
    });
  },
  removeAt(arr, [index]) {
    const i = Math.trunc(Number(index));
    if (!(i >= 0 && i < arr.length)) return undefined;
    return arr.splice(i, 1)[0];
  },
  insertAt(arr, [index, value]) {
    const i = Math.max(0, Math.min(arr.length, Math.trunc(Number(index)) || 0));
    arr.splice(i, 0, value);
  },
  removeElement(arr, [value]) {
    const i = arr.indexOf(value);
    if (i < 0) return false;
    arr.splice(i, 1);
    return true;
  },
  _pickRandom(arr) {
    if (arr.length === 0) return undefined;
    return arr[Math.floor(Math.random() * arr.length)];
  },
  get(arr, [index]) {
    return arr[Math.trunc(Number(index))];
  },
  set(arr, [index, value]) {
    arr[Math.trunc(Number(index))] = value;
  },
};

type StringMethod = (s: string, args: unknown[]) => unknown;

const STRING_METHODS: Record<string, StringMethod> = {
  compare(s, [other]) {
    const o = String(other);
    return s < o ? -1 : s > o ? 1 : 0;
  },
  isEmpty(s) {
    return s.length === 0;
  },
};

/** Method names the compiler routes through `__m`. */
export const ROUTED_METHODS: ReadonlySet<string> = new Set([...Object.keys(ARRAY_METHODS), ...Object.keys(STRING_METHODS)]);

/** Runtime of `__m(obj, name, ...args)`. Returns a value or a promise (the call site awaits it). */
export function callMethod(obj: unknown, name: string, ...args: unknown[]): unknown {
  if (Array.isArray(obj)) {
    const m = ARRAY_METHODS[name];
    if (m) return m(obj, args);
  } else if (typeof obj === "string") {
    const m = STRING_METHODS[name];
    if (m) return m(obj, args);
  }
  if (obj === null || obj === undefined) {
    throw new TypeError(`Cannot read properties of ${String(obj)} (reading '${name}')`);
  }
  const target = Object(obj) as Record<string, unknown>;
  const method = target[name];
  if (typeof method !== "function") throw new TypeError(`${name} is not a function`);
  return (method as Callback).apply(obj, args);
}
