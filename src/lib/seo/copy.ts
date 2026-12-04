import type { Locale } from './site'

type PageCopy = { title: string; description: string }

/**
 * Title/description per locale per page.
 *
 * Kept out of the UI dictionaries on purpose: search copy has length budgets
 * (title < 60, description < 155) that are not a concern of the UI strings, and
 * mixing them makes it easy to ship a title that Google truncates.
 */
const COPY: Record<'home' | 'blog' | 'projects' | 'about', Record<Locale, PageCopy>> = {
  home: {
    en: {
      title: 'Mina Hanna — Full Stack Developer & Prompt Engineer',
      description:
        'Portfolio and blog by Mina Hanna: full stack development, AI implementation, prompt engineering and Next.js projects.',
    },
    ar: {
      title: 'مينا حنا — مطوّر ويب متكامل ومهندس أوامر',
      description:
        'أعمال ومدونة مينا حنا: تطوير الويب المتكامل، تطبيق حلول الذكاء الاصطناعي، هندسة الأوامر ومشاريع Next.js.',
    },
    ru: {
      title: 'Мина Ханна — Full-stack разработчик и prompt-инженер',
      description:
        'Портфолио и блог Мины Ханны: full-stack разработка, внедрение ИИ, prompt-инжиниринг и проекты на Next.js.',
    },
  },
  blog: {
    en: {
      title: 'Blog — AI, Programming & Tech',
      description:
        'Articles on AI engineering, prompt engineering, Next.js and full stack development, written by Mina Hanna.',
    },
    ar: {
      title: 'المدونة — الذكاء الاصطناعي والبرمجة',
      description:
        'مقالات في هندسة الذكاء الاصطناعي، هندسة الأوامر، Next.js وتطوير الويب المتكامل بقلم مينا حنا.',
    },
    ru: {
      title: 'Блог — ИИ, программирование и технологии',
      description:
        'Статьи об инженерии ИИ, prompt-инжиниринге, Next.js и full-stack разработке от Мины Ханны.',
    },
  },
  projects: {
    en: {
      title: 'Projects — Full Stack & AI Work',
      description:
        'Selected projects: Next.js applications, AI service integrations and open-source tooling built by Mina Hanna.',
    },
    ar: {
      title: 'المشاريع — أعمال الويب والذكاء الاصطناعي',
      description:
        'مشاريع مختارة: تطبيقات Next.js، تكامل خدمات الذكاء الاصطناعي وأدوات مفتوحة المصدر من مينا حنا.',
    },
    ru: {
      title: 'Проекты — веб-разработка и ИИ',
      description:
        'Избранные проекты: приложения на Next.js, интеграции ИИ-сервисов и open-source инструменты Мины Ханны.',
    },
  },
  about: {
    en: {
      title: 'About Mina Hanna — AI Engineer & Developer',
      description:
        'AI implementation specialist and full stack developer, MSc student at LETI: experience, skills and how to get in touch.',
    },
    ar: {
      title: 'عن مينا حنا — مهندس ذكاء اصطناعي ومطوّر',
      description:
        'متخصص تطبيق الذكاء الاصطناعي ومطوّر ويب متكامل، طالب ماجستير في جامعة LETI: الخبرة والمهارات وطرق التواصل.',
    },
    ru: {
      title: 'О Мине Ханне — инженер ИИ и разработчик',
      description:
        'Специалист по внедрению ИИ и full-stack разработчик, магистрант ЛЭТИ: опыт, навыки и контакты.',
    },
  },
}

export type PageKey = keyof typeof COPY

export function pageCopy(page: PageKey, locale: Locale): PageCopy {
  return COPY[page][locale] ?? COPY[page].en
}
