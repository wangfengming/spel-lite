export interface Entry<T> {
  key: string;
  value: T;
}

export const mapToEntries = <T>(map?: Record<string, T>): Entry<T>[] => {
  if (!map) /* istanbul ignore next */ return [];
  return Object.keys(map).map((key) => ({ key, value: map[key] }));
};

export const entriesToMap = <T>(entries?: Entry<T> | Entry<T>[]): Record<string, T> => {
  const map: Record<string, T> = {};
  if (!entries) return map;
  const _entries = Array.isArray(entries) ? entries : [entries];
  _entries.forEach((entry) => {
    map[entry.key] = entry.value;
  });
  return map;
};

export const findLast = <T>(arr: T[], by: (item: T) => boolean): T | undefined => {
  for (let i = arr.length - 1; i >= 0; i--) {
    if (by(arr[i])) return arr[i];
  }
};

export const assign = Object.assign || /* istanbul ignore next */ ((a: any, ...rest: any[]) => {
  rest.forEach((item) => {
    Object.keys(item).forEach((k) => {
      a[k] = item[k];
    });
  });
  return a;
});
