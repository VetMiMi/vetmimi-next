import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  CalendarCheck,
  HandHeart,
  VideoCamera,
} from "@phosphor-icons/react/dist/ssr";
import { ed, PageEnd } from "@/components/Editorial";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import hewPhoto from "@/assets/human-experience-week/daw-mi-with-artwork-3.webp";

const step = "border-t border-[#d6cbd8] pt-[22px]";
const stepIcon =
  "mb-[18px] grid size-14 place-items-center rounded-full bg-[#eee4e2] text-rose";
const blockText = "leading-[1.8] text-muted";
const founderCard = "rounded-card bg-canvas p-7 max-md:p-6";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/our-mission">): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: "mission.metadata" });
  return pageMetadata(locale, "/our-mission", {
    title: t("title"),
    description: t("description"),
  });
}

export default async function OurMission({
  params,
}: PageProps<"/[locale]/our-mission">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("mission");

  const steps = [
    { key: "book", Icon: CalendarCheck },
    { key: "meet", Icon: VideoCamera },
    { key: "fund", Icon: HandHeart },
  ] as const;

  return (
    <div className={ed.page}>
      <section className={`${ed.container} ${ed.section} ${ed.split}`}>
        <div>
          <p className={ed.label}>{t("hero.label")}</p>
          <h1 className={ed.h1}>{t("hero.title")}</h1>
          <p className={ed.lead}>{t("hero.lead")}</p>
          <p className={ed.text}>{t("hero.text")}</p>
          <div className={ed.actions}>
            <Link className={ed.button} href="/book">
              {t("hero.cta")}
            </Link>
          </div>
        </div>
        <figure className="relative max-w-[460px] justify-self-end before:absolute before:inset-0 before:rotate-3 before:rounded-[6px] before:bg-rose/22 max-md:justify-self-center">
          <Image
            className="relative block aspect-[4/5] w-full -rotate-2 rounded-[6px] bg-white object-cover p-2.5 shadow-lifted"
            src={hewPhoto}
            alt={t("field.photoAlt")}
            sizes="(max-width: 767px) 100vw, 460px"
            preload
            placeholder="blur"
          />
        </figure>
      </section>
      <section className="bg-paper">
        <div className={`${ed.container} ${ed.section}`}>
          <p className={ed.label}>{t("model.label")}</p>
          <h2 className={ed.h2}>{t("model.title")}</h2>
          <p className={ed.lead}>{t("model.intro")}</p>
          <div className="mt-9 grid grid-cols-3 gap-[30px] max-md:grid-cols-1">
            {steps.map(({ key, Icon }) => (
              <div key={key} className={step}>
                <span className={stepIcon} aria-hidden>
                  <Icon size={30} weight="duotone" />
                </span>
                <h3 className={ed.h3}>{t(`model.${key}.title`)}</h3>
                <p className={blockText}>{t(`model.${key}.text`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className={`${ed.container} ${ed.section}`}>
        <p className={ed.label}>{t("field.label")}</p>
        <h2 className={ed.h2}>{t("field.title")}</h2>
        <p className={ed.lead}>{t("field.text")}</p>
      </section>
      <section className="bg-paper">
        <div className={`${ed.container} ${ed.section}`}>
          <p className={ed.label}>{t("founders.label")}</p>
          <h2 className={ed.h2}>{t("founders.title")}</h2>
          <div className="mt-9 grid grid-cols-2 gap-[30px] max-md:grid-cols-1">
            {(["dawMi", "noel"] as const).map((key) => (
              <div key={key} className={founderCard}>
                <h3 className={ed.h3}>{t(`founders.${key}.name`)}</h3>
                <p className={ed.label}>{t(`founders.${key}.role`)}</p>
                <p className={blockText}>{t(`founders.${key}.text`)}</p>
              </div>
            ))}
          </div>
          <Link className={`${ed.link} mt-8 inline-block`} href="/about">
            {t("founders.aboutLink")}
          </Link>
        </div>
      </section>
      <section className={`${ed.container} ${ed.section}`}>
        <p className={ed.label}>{t("next.label")}</p>
        <h2 className={ed.h2}>{t("next.title")}</h2>
        <p className={ed.lead}>{t("next.text")}</p>
      </section>
      <PageEnd
        title={t("end.title")}
        text={t("end.text")}
        href="/book"
        label={t("end.label")}
      />
    </div>
  );
}
