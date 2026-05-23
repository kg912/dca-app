import { STORAGE_KEY, COMPARE_STORAGE_KEY } from "../constants";
import type { SaveEntry, CompareSaveEntry } from "../types";

export const loadSaves = (): SaveEntry[] => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
};

export const loadCompareSaves = (): CompareSaveEntry[] => {
  try {
    return JSON.parse(localStorage.getItem(COMPARE_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
};

export const persistSaves = (v: SaveEntry[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
  } catch {
    // silently ignore storage errors (e.g. private browsing quota)
  }
};

export const persistCompareSaves = (v: CompareSaveEntry[]): void => {
  try {
    localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(v));
  } catch {
    // silently ignore storage errors
  }
};
