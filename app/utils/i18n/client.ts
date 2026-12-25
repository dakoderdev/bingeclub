"use client";
import { createContext, useContext } from "react";
import { translations, type Locale } from ".";

const LocaleContext = createContext<Locale>("en");

export function useTranslations() {
  return translations[useContext(LocaleContext)];
}

export const LocaleProvider = LocaleContext.Provider;
