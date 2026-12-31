import type { Checked } from "./words.ts";
export type Language = { code: string; name: string; own: string; rtl?: boolean };
/** Languages a sheet can hold. The machine compares only the first three. In all others people do all of the checking. */
export const LANGUAGES: Language[] = [
  { code: "es", name: "Spanish", own: "Español" }, { code: "pt", name: "Portuguese (Brazil)", own: "Português" }, { code: "zh", name: "Chinese (Simplified)", own: "简体中文" },
  { code: "am", name: "Amharic", own: "አማርኛ" }, { code: "ar", name: "Arabic", own: "العربية", rtl: true }, { code: "bn", name: "Bengali", own: "বাংলা" }, { code: "my", name: "Burmese", own: "မြန်မာ" }, { code: "fa", name: "Dari and Farsi", own: "فارسی", rtl: true },
  { code: "fr", name: "French", own: "Français" }, { code: "ht", name: "Haitian Creole", own: "Kreyòl ayisyen" }, { code: "hi", name: "Hindi", own: "हिन्दी" }, { code: "hmn", name: "Hmong", own: "Hmoob" }, { code: "ko", name: "Korean", own: "한국어" },
  { code: "mix", name: "Mixteco", own: "Tu'un Savi" }, { code: "ne", name: "Nepali", own: "नेपाली" }, { code: "ps", name: "Pashto", own: "پښتو", rtl: true }, { code: "pl", name: "Polish", own: "Polski" }, { code: "ru", name: "Russian", own: "Русский" }, { code: "so", name: "Somali", own: "Soomaali" },
  { code: "sw", name: "Swahili", own: "Kiswahili" }, { code: "tl", name: "Tagalog", own: "Tagalog" }, { code: "ti", name: "Tigrinya", own: "ትግርኛ" }, { code: "uk", name: "Ukrainian", own: "Українська" }, { code: "ur", name: "Urdu", own: "اردو", rtl: true }, { code: "vi", name: "Vietnamese", own: "Tiếng Việt" },
];
export const ENGLISH_LANGUAGE: Language = { code: "en", name: "English", own: "English" };
export const language = (code: string): Language => (code === "en" ? ENGLISH_LANGUAGE : LANGUAGES.find((l) => l.code === code)) ?? { code: "und", name: code, own: code };
export const checked = (code: string): code is Exclude<Checked, "en"> => code === "es" || code === "pt" || code === "zh";
