// Deprecated: persistence now lives in ./store.ts (file-backed JSON store).
// Kept as a thin re-export so any lingering imports keep working.
export { getEntries, addEntry, deleteEntry } from "./store";
