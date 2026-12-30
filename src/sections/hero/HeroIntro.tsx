import { useMemo, useState } from "react";

import {
  PerspectiveTunnel,
  type PerspectiveTunnelItem,
} from "../../components/ui/perspective-tunnel-hero";
import { serviceCategories, services } from "../../config/services";
import { useI18n } from "../../i18n/I18nProvider";
import { detectTier } from "../../lib/device";
import { prefersReducedMotion } from "../../lib/motion";

/**
 * The home page's opening act: the Cyber++ panel, then a corridor of the
 * studio's services, then the hero. Mounted only when the device can afford
 * it — weak devices, data-saver visitors and reduced-motion preferences go
 * straight to the hero, which already has a static poster.
 */

/** Curated order: the studio's digital services. */
const CARD_IDS = [
  "websites",
  "ecommerce",
  "mobile-apps",
  "desktop-apps",
  "custom-software",
] as const;

/** Blender renders in /public/visuals/objects. */
const OBJECTS: Record<(typeof CARD_IDS)[number], string> = {
  websites: "website",
  ecommerce: "store",
  "mobile-apps": "mobile",
  "desktop-apps": "desktop",
  "custom-software": "software",
};

const TONES: Record<string, PerspectiveTunnelItem["tone"]> = {
  web: "ember",
  apps: "volt",
  software: "violet",
  documents: "ember",
  online: "volt",
  payments: "violet",
};

export function HeroIntro() {
  const { t, pick } = useI18n();
  const [enabled] = useState(
    () => !prefersReducedMotion() && detectTier() !== "low",
  );

  const items = useMemo<PerspectiveTunnelItem[]>(() => {
    return CARD_IDS.flatMap((id) => {
      const service = services.find((s) => s.id === id);
      if (!service) return [];
      const category = serviceCategories.find((c) => c.id === service.category);
      return [
        {
          key: service.id,
          title: pick(service.title),
          meta: category ? pick(category.title) : "",
          icon: service.icon,
          image: `${import.meta.env.BASE_URL}visuals/objects/${OBJECTS[id]}.webp`,
          tone: TONES[service.category] ?? "ember",
          // The workstation card is the direct link to the hero's 3D set:
          // give it a slower pass so it can actually be read.
          linger: service.id === "desktop-apps" ? 0.28 : undefined,
        },
      ];
    });
  }, [pick]);

  if (!enabled) return <span id="top" />;

  return (
    <PerspectiveTunnel
      items={items}
      eyebrow={t.hero.eyebrow}
      tagline={t.common.tagline}
      hint={t.hero.introHint}
    />
  );
}
