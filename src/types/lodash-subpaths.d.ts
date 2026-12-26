declare module 'lodash/cloneDeep.js' {
  export default function cloneDeep<T>(value: T): T
}
declare module 'lodash/debounce.js' {
  export default function debounce<T extends (...args: never[]) => unknown>(
    func: T,
    wait?: number,
  ): T & { cancel(): void; flush(): ReturnType<T> }
}
