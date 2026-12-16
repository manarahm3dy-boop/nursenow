"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { translations, type Lang } from "./translations";

interface LanguageContextValue {
  lang: Lang;
  dir: "rtl" | "ltr";
  t: (typeof translations)[Lang];
  setLang: (next: Lang) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "ar",
  dir: "rtl",
  t: translations.ar,
  setLang: async () => {},
});

export function LanguageProvider({
  initialLang = "ar",
  children,
}: {
  initialLang?: Lang;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback(
    async (next: Lang) => {
      setLangState(next);
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
      document.cookie = `nn_lang=${next}; path=/; max-age=31536000; SameSite=Lax`;
      try {
        await fetch("/api/language", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language: next }),
        });
      } catch {
        // Ignore network errors when persisting language preference
      }
      router.refresh();
    },
    [router]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        dir: lang === "ar" ? "rtl" : "ltr",
        t: translations[lang],
        setLang,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
