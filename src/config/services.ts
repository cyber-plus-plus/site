/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SERVICES — the single source of truth for everything Cyber++ offers.
 * ─────────────────────────────────────────────────────────────────────────────
 *  The page layout never hardcodes a service. To change what is shown:
 *
 *   • ADD a service      → append an object to `services` below.
 *   • REMOVE a service   → delete its object (or set `hidden: true`).
 *   • REORDER            → change `order` (lower = first) or move the object.
 *   • ADD a category     → append to `serviceCategories`, then use its `id`.
 *
 *  `kind: 'digital'`  → rendered in the Digital Studio section.
 *  `kind: 'everyday'` → rendered in the Everyday (cybercoffee) section.
 *
 *  Digital services with `featured: true` get the large interactive
 *  showcase (browser / phone / desktop / terminal / store mock-up chosen by
 *  `showcase`). Non-featured ones appear in the compact list underneath.
 *
 *  `icon` must be a name from src/components/Icon.tsx (TypeScript will tell
 *  you if it is not).
 *
 *  Full walkthrough with copy-paste examples: docs/CUSTOMIZING.md
 */
import type { IconName } from '../components/Icon'
import type { LocalizedText } from '../i18n/types'

export type ServiceKind = 'digital' | 'everyday'
export type ShowcaseKind = 'browser' | 'store' | 'phone' | 'desktop' | 'terminal'

export interface ServiceCategory {
  id: string
  kind: ServiceKind
  icon: IconName
  title: LocalizedText
  /** Short line under the category title (everyday section). */
  blurb?: LocalizedText
  order?: number
}

export interface Service {
  /** Unique, stable id (used for keys and the contact form). */
  id: string
  kind: ServiceKind
  /** Must match a `serviceCategories[].id` of the same kind. */
  category: string
  icon: IconName
  title: LocalizedText
  description: LocalizedText
  /** Optional short tags (e.g. technologies or deliverables). */
  points?: LocalizedText[]
  /** Digital only: give this service the big showcase treatment. */
  featured?: boolean
  /** Digital featured only: which mock-up illustrates it. */
  showcase?: ShowcaseKind
  /** Optional external link (e.g. a dedicated page). */
  link?: string | null
  order?: number
  hidden?: boolean
}

export const serviceCategories: ServiceCategory[] = [
  // ── Digital studio ──────────────────────────────────────────────────────
  {
    id: 'web',
    kind: 'digital',
    icon: 'globe',
    title: { ar: 'الويب', fr: 'Web', en: 'Web' },
  },
  {
    id: 'apps',
    kind: 'digital',
    icon: 'smartphone',
    title: { ar: 'التطبيقات', fr: 'Applications', en: 'Apps' },
  },
  {
    id: 'software',
    kind: 'digital',
    icon: 'code',
    title: { ar: 'البرمجيات', fr: 'Logiciels', en: 'Software' },
  },
  // ── Everyday cybercoffee ────────────────────────────────────────────────
  {
    id: 'documents',
    kind: 'everyday',
    icon: 'file-text',
    title: { ar: 'الوثائق', fr: 'Documents', en: 'Documents' },
    blurb: {
      ar: 'طباعة، مسح ضوئي، نسخ وتنسيق — بسرعة وبعناية.',
      fr: 'Impression, scan, copie et mise en forme — vite et soigné.',
      en: 'Printing, scanning, copies and formatting — fast and tidy.',
    },
  },
  {
    id: 'online',
    kind: 'everyday',
    icon: 'clipboard',
    title: { ar: 'الإجراءات عبر الإنترنت', fr: 'Démarches en ligne', en: 'Online procedures' },
    blurb: {
      ar: 'تسجيلات، استمارات وحسابات — نُنجزها معك خطوة بخطوة.',
      fr: 'Inscriptions, formulaires et comptes — on les fait ensemble, pas à pas.',
      en: 'Registrations, forms and accounts — done with you, step by step.',
    },
  },
  {
    id: 'payments',
    kind: 'everyday',
    icon: 'credit-card',
    title: { ar: 'الدفع والفواتير', fr: 'Paiements & factures', en: 'Payments & bills' },
    blurb: {
      ar: 'مساعدة في تسديد الفواتير والمدفوعات الإلكترونية.',
      fr: 'Aide au règlement des factures et aux paiements en ligne.',
      en: 'Help settling bills and making online payments.',
    },
  },
]

export const services: Service[] = [
  // ══════════════════════════ DIGITAL STUDIO (featured showcase) ══════════
  {
    id: 'websites',
    kind: 'digital',
    category: 'web',
    icon: 'layout',
    featured: true,
    showcase: 'browser',
    title: { ar: 'تصميم وتطوير المواقع', fr: 'Création de sites web', en: 'Website design & development' },
    description: {
      ar: 'مواقع سريعة، أنيقة ومتجاوبة مع كل الشاشات — مصممة لتعكس نشاطك وتجلب لك العملاء.',
      fr: 'Des sites rapides, élégants et adaptés à tous les écrans — pensés pour votre activité et vos clients.',
      en: 'Fast, polished, responsive websites — designed around your business and your customers.',
    },
    points: [
      { ar: 'مواقع الشركات', fr: 'Sites vitrines', en: 'Business sites' },
      { ar: 'متعدد اللغات', fr: 'Multilingue', en: 'Multilingual' },
      { ar: 'متوافق مع الهاتف', fr: 'Mobile first', en: 'Mobile first' },
    ],
  },
  {
    id: 'ecommerce',
    kind: 'digital',
    category: 'web',
    icon: 'shopping-bag',
    featured: true,
    showcase: 'store',
    title: { ar: 'المتاجر الإلكترونية', fr: 'Boutiques en ligne', en: 'Online stores & e-commerce' },
    description: {
      ar: 'متجر إلكتروني يعرض منتجاتك، يستقبل الطلبات ويسهّل على زبائنك الشراء.',
      fr: 'Une boutique qui présente vos produits, reçoit les commandes et simplifie l’achat pour vos clients.',
      en: 'A store that showcases your products, takes orders and makes buying effortless.',
    },
    points: [
      { ar: 'كتالوج المنتجات', fr: 'Catalogue produits', en: 'Product catalogue' },
      { ar: 'إدارة الطلبات', fr: 'Gestion des commandes', en: 'Order management' },
    ],
  },
  {
    id: 'mobile-apps',
    kind: 'digital',
    category: 'apps',
    icon: 'smartphone',
    featured: true,
    showcase: 'phone',
    title: { ar: 'تطبيقات الهاتف', fr: 'Applications mobiles', en: 'Mobile applications' },
    description: {
      ar: 'تطبيقات Android وiOS سلسة وسهلة الاستعمال، من الفكرة إلى النشر.',
      fr: 'Des applications Android et iOS fluides et intuitives, de l’idée à la publication sur le store.',
      en: 'Smooth, intuitive Android and iOS apps — from first idea to release.',
    },
    points: [
      { ar: 'Android و iOS', fr: 'Android & iOS', en: 'Android & iOS' },
      { ar: 'تصميم الواجهات', fr: 'Design UI/UX', en: 'UI/UX design' },
      { ar: 'النشر على المتاجر', fr: 'Publication', en: 'Store release' },
    ],
  },
  {
    id: 'desktop-apps',
    kind: 'digital',
    category: 'apps',
    icon: 'monitor',
    featured: true,
    showcase: 'desktop',
    title: { ar: 'تطبيقات الحاسوب', fr: 'Applications de bureau', en: 'Desktop applications' },
    description: {
      ar: 'برامج لنظام Windows وغيره: تسيير المخزون، الصندوق، الزبائن… مصممة حسب طريقة عملك.',
      fr: 'Des logiciels Windows et multiplateformes : stock, caisse, clients… taillés pour votre façon de travailler.',
      en: 'Windows and cross-platform software — stock, checkout, clients… shaped around how you work.',
    },
    points: [
      { ar: 'Windows', fr: 'Windows', en: 'Windows' },
      { ar: 'يعمل دون إنترنت', fr: 'Hors ligne', en: 'Works offline' },
      { ar: 'قواعد بيانات', fr: 'Bases de données', en: 'Databases' },
    ],
  },
  {
    id: 'custom-software',
    kind: 'digital',
    category: 'software',
    icon: 'code',
    featured: true,
    showcase: 'terminal',
    title: { ar: 'برمجيات وحلول مخصصة', fr: 'Logiciels & solutions sur mesure', en: 'Custom software & solutions' },
    description: {
      ar: 'لديك مشكلة أو فكرة خاصة؟ نحلّلها معك ونبني الأداة الرقمية التي تناسبها تماماً.',
      fr: 'Un besoin particulier ? On l’analyse ensemble et on construit l’outil numérique qui lui correspond.',
      en: 'A specific need? We analyse it together and build the digital tool that fits it exactly.',
    },
    points: [
      { ar: 'أتمتة المهام', fr: 'Automatisation', en: 'Automation' },
      { ar: 'لوحات التحكم', fr: 'Tableaux de bord', en: 'Dashboards' },
      { ar: 'ربط الأنظمة', fr: 'Intégrations', en: 'Integrations' },
    ],
  },

  // ══════════════════════════ DIGITAL STUDIO (compact list) ═══════════════
  {
    id: 'business-websites',
    kind: 'digital',
    category: 'web',
    icon: 'building',
    title: { ar: 'مواقع الشركات والمحلات', fr: 'Sites pour entreprises et commerces', en: 'Business & shop websites' },
    description: {
      ar: 'حضور احترافي على الإنترنت: خدماتك، عنوانك وطرق التواصل معك.',
      fr: 'Une présence pro en ligne : vos services, votre adresse, vos contacts.',
      en: 'A professional online presence: your services, location and contact details.',
    },
  },
  {
    id: 'landing-pages',
    kind: 'digital',
    category: 'web',
    icon: 'zap',
    title: { ar: 'صفحات الهبوط', fr: 'Landing pages', en: 'Landing pages' },
    description: {
      ar: 'صفحة واحدة مركّزة لإطلاق منتج، عرض أو حدث.',
      fr: 'Une page unique et percutante pour un produit, une offre ou un événement.',
      en: 'One focused page to launch a product, an offer or an event.',
    },
  },
  {
    id: 'redesign',
    kind: 'digital',
    category: 'web',
    icon: 'refresh',
    title: { ar: 'تجديد وتحسين المواقع', fr: 'Refonte & amélioration de sites', en: 'Website redesigns & improvements' },
    description: {
      ar: 'نعيد الحياة لموقعك: تصميم عصري، سرعة أكبر وتوافق مع الهاتف.',
      fr: 'On redonne vie à votre site : design moderne, plus rapide, adapté au mobile.',
      en: 'Bring your site back to life: modern design, faster, mobile-ready.',
    },
  },

  // ══════════════════════════ EVERYDAY — DOCUMENTS ═════════════════════════
  {
    id: 'printing',
    kind: 'everyday',
    category: 'documents',
    icon: 'printer',
    title: { ar: 'الطباعة', fr: 'Impression', en: 'Printing' },
    description: {
      ar: 'طباعة الوثائق بالأبيض والأسود أو بالألوان.',
      fr: 'Impression de documents en noir & blanc ou en couleur.',
      en: 'Document printing in black & white or colour.',
    },
  },
  {
    id: 'scanning',
    kind: 'everyday',
    category: 'documents',
    icon: 'scan',
    title: { ar: 'المسح الضوئي', fr: 'Scan', en: 'Scanning' },
    description: {
      ar: 'تحويل وثائقك الورقية إلى ملفات PDF أو صور.',
      fr: 'Numérisation de vos documents en PDF ou en image.',
      en: 'Turn paper documents into PDFs or images.',
    },
  },
  {
    id: 'photocopy',
    kind: 'everyday',
    category: 'documents',
    icon: 'copy',
    title: { ar: 'النسخ', fr: 'Photocopie', en: 'Photocopying' },
    description: {
      ar: 'نسخ سريعة وواضحة لكل وثائقك.',
      fr: 'Des copies nettes et rapides de vos documents.',
      en: 'Clean, quick copies of your documents.',
    },
  },
  {
    id: 'formatting',
    kind: 'everyday',
    category: 'documents',
    icon: 'file-text',
    title: { ar: 'تحضير وتنسيق الوثائق', fr: 'Saisie & mise en forme', en: 'Document preparation & formatting' },
    description: {
      ar: 'كتابة، تنسيق وتصحيح: سيرة ذاتية، طلبات، رسائل…',
      fr: 'Saisie, mise en page et correction : CV, demandes, lettres…',
      en: 'Typing, layout and clean-up: CVs, requests, letters…',
    },
  },

  // ══════════════════════════ EVERYDAY — ONLINE PROCEDURES ═════════════════
  {
    id: 'registrations',
    kind: 'everyday',
    category: 'online',
    icon: 'user-plus',
    title: { ar: 'التسجيلات وإنشاء الحسابات', fr: 'Inscriptions & création de comptes', en: 'Registrations & account creation' },
    description: {
      ar: 'التسجيل في المنصات الإلكترونية وإنشاء حساباتك بأمان.',
      fr: 'Inscription sur les plateformes en ligne et création de vos comptes en toute sécurité.',
      en: 'Sign-ups on online platforms and safe account creation.',
    },
  },
  {
    id: 'admin-forms',
    kind: 'everyday',
    category: 'online',
    icon: 'clipboard',
    title: { ar: 'الاستمارات والإجراءات الإدارية', fr: 'Formulaires & démarches administratives', en: 'Online forms & admin procedures' },
    description: {
      ar: 'ملء الاستمارات الإلكترونية ومتابعة إجراءاتك الإدارية.',
      fr: 'Remplissage des formulaires en ligne et suivi de vos démarches.',
      en: 'Filling in online forms and following up your procedures.',
    },
  },
  {
    id: 'applications-help',
    kind: 'everyday',
    category: 'online',
    icon: 'send',
    title: { ar: 'الطلبات والاشتراكات', fr: 'Candidatures & abonnements', en: 'Applications & subscriptions' },
    description: {
      ar: 'مساعدة في إيداع الطلبات، الاشتراكات واستعمال الخدمات الإلكترونية.',
      fr: 'Aide au dépôt de candidatures, aux abonnements et aux services en ligne.',
      en: 'Help with applications, subscriptions and online services.',
    },
  },

  // ══════════════════════════ EVERYDAY — PAYMENTS ══════════════════════════
  {
    id: 'bills',
    kind: 'everyday',
    category: 'payments',
    icon: 'receipt',
    title: { ar: 'تسديد الفواتير', fr: 'Paiement des factures', en: 'Bill payments' },
    description: {
      ar: 'مساعدة في تسديد فواتيرك عبر الإنترنت.',
      fr: 'Aide au règlement de vos factures en ligne.',
      en: 'Help paying your bills online.',
    },
  },
  {
    id: 'online-payments',
    kind: 'everyday',
    category: 'payments',
    icon: 'credit-card',
    title: { ar: 'المدفوعات الإلكترونية', fr: 'Paiements en ligne', en: 'Online payments' },
    description: {
      ar: 'مرافقة في عمليات الدفع عبر الإنترنت خطوة بخطوة.',
      fr: 'Accompagnement pour vos paiements en ligne, étape par étape.',
      en: 'Step-by-step guidance for online payments.',
    },
  },
]

// ─── helpers used by the sections (no need to edit) ──────────────────────────
const byOrder = <T extends { order?: number }>(a: T, b: T) => (a.order ?? 0) - (b.order ?? 0)

export function categoriesOf(kind: ServiceKind): ServiceCategory[] {
  return serviceCategories.filter((c) => c.kind === kind).sort(byOrder)
}

export function servicesOf(kind: ServiceKind, category?: string): Service[] {
  return services
    .filter((s) => !s.hidden && s.kind === kind && (category ? s.category === category : true))
    .sort(byOrder)
}
