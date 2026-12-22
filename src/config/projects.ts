/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  PORTFOLIO — projects shown in the "Work" section.
 * ─────────────────────────────────────────────────────────────────────────────
 *  To add a project, append an object to `projects`. Only `id`, `category`,
 *  `title` and `description` are required — everything else is optional and
 *  the card adapts automatically (no image → an illustrated mock-up is drawn,
 *  no URL → no link button, etc.).
 *
 *  Images: put files in /public/projects/ and reference them as
 *  '/projects/my-shop.webp'. Recommended: WebP, 1600×1000 for websites and
 *  desktop apps, 900×1800 for phone screens.
 *
 *  Full walkthrough: docs/CUSTOMIZING.md
 */
import type { LocalizedText } from '../i18n/types'

const publicBase = import.meta.env.BASE_URL

export type ProjectCategory = 'web' | 'mobile' | 'desktop' | 'other'

export interface Project {
  id: string
  category: ProjectCategory
  title: LocalizedText
  description: LocalizedText
  /** Main preview image (screenshot). Optional. */
  image?: string
  /** Extra screenshots, shown in the project dialog. */
  gallery?: string[]
  /** Link to the live website / store page / project page. */
  url?: string | null
  /** Link to a demo, video or prototype. */
  demoUrl?: string | null
  /** e.g. ['Android', 'iOS'] or ['Windows']. */
  platforms?: string[]
  /** e.g. ['React', 'Firebase']. */
  tech?: string[]
  year?: number
  /** Accent colour for the illustrated mock-up when there is no image. */
  accent?: string
  /** Marks example content — rendered with an "Example" badge. */
  placeholder?: boolean
  order?: number
  hidden?: boolean
}

/** Set to false to hide every `placeholder: true` project at once. */
export const showPlaceholderProjects = false

export const projects: Project[] = [
  {
    id: 'phantrix',
    category: 'desktop',
    order: 1,
    accent: '#1fb6ff',
    year: 2026,
    image: `${publicBase}projects/phantrix-dashboard.webp`,
    title: { ar: 'Phantrix VPN', fr: 'Phantrix VPN', en: 'Phantrix VPN' },
    description: {
      ar: 'عميل VPN مجاني ومفتوح المصدر لـ OpenVPN، مطوّر بـ Flutter. مع مفتاح إيقاف وتقسيم النفق حسب التطبيق وأدوات تشخيص على Windows.',
      fr: 'Client VPN gratuit et open source pour OpenVPN, développé avec Flutter. Se connecte via les relais publics VPN Gate, avec kill switch, split tunnelling par application et diagnostics sous Windows.',
      en: 'Free, open-source OpenVPN client built with Flutter. Connects through public VPN Gate relays, with a kill switch, per-app split tunnelling and diagnostics on Windows.',
    },
    url: 'https://github.com/LaymonGames/phantrix-vpn',
    platforms: ['Windows'],
    tech: ['Flutter', 'Dart'],
  },
  {
    id: 'moltazim',
    category: 'mobile',
    order: 2,
    accent: '#2bb673',
    year: 2026,
    image: `${publicBase}projects/moltazim.webp`,
    title: { ar: 'Moltazim', fr: 'Moltazim', en: 'Moltazim' },
    description: {
      ar: 'تطبيق أندرويد للعبادة اليومية: مواقيت الصلاة والتذكيرات، وضع تركيز الصلاة، القرآن دون اتصال (حفص وورش)، الحفظ، الأذكار، القبلة، التقويم الهجري النافذة في الشاشة الرئيسية.',
      fr: 'Application Android pour le culte quotidien : horaires de prière et rappels, Prayer Focus, Coran hors ligne (Hafs et Warsh), mémorisation, dhikr, Qibla, calendrier hégirien et widget d’écran d’accueil.',
      en: 'Android app for daily worship: prayer times and reminders, Prayer Focus, offline Quran (Hafs and Warsh), memorization tools, dhikr, Qibla, Hijri calendar and a home screen widget.',
    },
    url: 'https://play.google.com/store/apps/details?id=com.laymonstudio.moltazim',
    platforms: ['Android'],
    tech: ['Flutter', 'Dart'],
  },
  {
    id: 'cyber-plus-plus',
    category: 'web',
    order: 3,
    accent: '#ff7a1a',
    year: 2026,
    image: `${publicBase}projects/cyber-plus-plus.webp`,
    title: { ar: 'موقع Cyber++', fr: 'Site Cyber++', en: 'Cyber++ website' },
    description: {
      ar: 'الموقع الرسمي لـ Cyber++: موقع بثلاث لغات (العربية والفرنسية والإنجليزية) يدعم RTL، بوضعين فاتح وداكن ومكتب عمل ثلاثي الأبعاد تفاعلي مبني في Blender.',
      fr: 'Site officiel de Cyber++ : trilingue (arabe, français, anglais), compatible RTL, thèmes clair et sombre et poste de travail 3D interactif construit dans Blender.',
      en: 'Official Cyber++ website: trilingual (Arabic, French, English), RTL-ready, with dark and light themes and an interactive 3D workstation built in Blender.',
    },
    url: null,
    platforms: ['Web'],
    tech: ['React', 'TypeScript', 'Vite', 'Three.js', 'Blender'],
  },
]

export function visibleProjects(): Project[] {
  return projects
    .filter((p) => !p.hidden && (showPlaceholderProjects || !p.placeholder))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}
