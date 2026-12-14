import type { Locale } from "@tranki/core";
import { getRequestConfig } from "next-intl/server";
import {
  getCurrentMemberContext,
  getPreferredLocaleCookie,
} from "../lib/session";

function resolveFallbackLocale(raw?: string): Locale {
  return raw === "en" ? "en" : "es";
}

async function resolveRequestLocale(): Promise<Locale> {
  try {
    const { memberContext } = await getCurrentMemberContext();
    if (memberContext) {
      return memberContext.member.locale;
    }
  } catch {
    // Fall back safely during static prerendering or when DB is unreachable.
  }

  try {
    const cookieLocale = await getPreferredLocaleCookie();
    if (cookieLocale) {
      return cookieLocale;
    }
  } catch {
    // cookies() is unavailable during static prerendering.
  }

  return resolveFallbackLocale(process.env.TRANKI_DEFAULT_LOCALE);
}

export default getRequestConfig(async () => {
  const locale = await resolveRequestLocale();
  const messages = (await import(`../../messages/${locale}.json`)).default;

  return {
    locale,
    messages,
  };
});
