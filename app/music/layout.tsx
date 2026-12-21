import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Музыка',
  description:
    'Что играет прямо сейчас: прослушивания, история, любимые артисты и топ треков из ListenBrainz — с настоящими обложками.',
  alternates: { canonical: '/music' },
  openGraph: {
    type: 'website',
    title: 'Музыка · SH20FK',
    description: 'Текущий трек, история прослушиваний и топ артистов из ListenBrainz.',
    url: '/music',
  },
};

export default function MusicLayout({ children }: { children: React.ReactNode }) {
  return children;
}