import type { Metadata } from 'next';
import { ChangelogContent } from '@/components/ChangelogContent';

export const metadata: Metadata = {
  title: 'Changelog — LosPerris Help',
  description: 'Cambios recientes del bot y del panel LosPerris Help.',
};

export default function ChangelogPage() {
  return <ChangelogContent />;
}
