import { getTranslations } from "next-intl/server";

export default async function HomePage() {
  const t = await getTranslations("app");

  return (
    <main style={{ maxWidth: 720, margin: "4rem auto", padding: "0 1.5rem", fontFamily: "system-ui, sans-serif" }}>
      <h1>{t("name")}</h1>
      <p>{t("tagline")}</p>
      <p>{t("sliceStatus")}</p>
    </main>
  );
}
