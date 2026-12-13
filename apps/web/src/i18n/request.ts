import { getRequestConfig } from "next-intl/server";

const SUPPORTED_LOCALES = ["es", "en"] as const;
type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

function resolveLocale(raw?: string): SupportedLocale {
  return raw === "en" ? "en" : "es";
}

export default getRequestConfig(async () => {
  const locale = resolveLocale(process.env.TRANKI_DEFAULT_LOCALE);
  const messages = (await import(`../../messages/${locale}.json`)).default;

  return {
    locale,
    messages,
  };
});
