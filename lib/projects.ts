export type ProjectItem = {
  id: string;
  slug: string;
  year: string;
  type: string;
  title: string;
  summary: string;
  details: string;
  role: string;
  status: string;
  tags: string[];
  highlights: string[];
  href?: string;
  hrefLabel?: string;
};

export const PROJECTS: ProjectItem[] = [
  {
    id: '01',
    slug: 'niosmess',
    year: '2024-2026',
    type: 'Mobile / Flutter',
    title: 'NiosMess',
    summary: 'Кроссплатформенный мессенджер на Flutter с живым обменом сообщениями по WebSockets и плавной физикой экранов.',
    details: 'Спроектировал клиентскую архитектуру, реактивное состояние чатов, оптимистичную отправку и плавные переходы между диалогами без просадок на слабых устройствах.',
    role: 'Mobile & UI Engineering',
    status: 'В развитии',
    tags: ['Flutter', 'Dart', 'WebSockets'],
    highlights: [
      'Двусторонний WebSocket-транспорт с автоматическим переподключением',
      'Оптимистичный рендер ленты сообщений и кастомные переходы экранов',
      'Адаптивная тёмная тема и акцентная типографика',
    ],
  },
  {
    id: '02',
    slug: 'project3',
    year: '2026',
    type: 'Minecraft Mod / Fabric',
    title: 'Project3',
    summary: 'Клиентский мод для Minecraft на Fabric с кастомным рендером, шейдерными проходами и переработанным HUD.',
    details: 'Написал модуль рендеринга на MinecraftGL и Fabric API: чистый визуальный язык внутри игры, мягкие переходы меню и стабильный фреймтайм без лишних аллокаций в кадре.',
    role: 'Graphics & Modding',
    status: 'Активная сборка',
    tags: ['Java', 'Fabric API', 'MinecraftGL'],
    highlights: [
      'Кастомный UI-пайплайн и анимации поверх игрового цикла',
      'Низкий оверхед на кадр и аккуратная работа с буферами OpenGL',
      'Модульная структура фич под актуальный Fabric Loader',
    ],
  },
  {
    id: '03',
    slug: 'sh20fk-signal',
    year: '2026',
    type: 'Web / Creative Dev',
    title: 'SH20FK.RU',
    summary: 'Этот сайт: реактивное портфолио, где 3D-шейдер, векторное поле и палитра живут в такт с треком из ListenBrainz.',
    details: 'Объединил Lenis, GSAP и Three.js в единый тактовый цикл Tempus, подключил динамический подбор акцента из обложек, серверный image-proxy на sharp и многослойную защиту формы.',
    role: 'Design & Full-Stack Frontend',
    status: 'Продакшн',
    tags: ['Next.js', 'Three.js', 'GLSL', 'ListenBrainz'],
    highlights: [
      'Единый RAF-оркестратор Tempus для скролла, анимаций и WebGL',
      'Живая цветовая тема из обложки текущего трека без мигания при старте',
      'Интерактивный фон, 404 с ASCII-шейдером и плавный отклик на курсор и скролл',
    ],
    href: '/music',
    hrefLabel: 'Открыть /music',
  },
];
