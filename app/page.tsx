import { Hero } from '@/components/sections/Hero';
import { SelectedWorks } from '@/components/sections/SelectedWorks';
import { About } from '@/components/sections/About';

export default function Home() {
  return (
    <main className="min-h-[100dvh]">
      <Hero />
      <SelectedWorks />
      <About />
    </main>
  );
}
