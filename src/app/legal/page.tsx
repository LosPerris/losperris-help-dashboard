import type { Metadata } from 'next';
import { LegalContent } from '@/components/LegalContent';

export const metadata: Metadata = {
  title: 'Privacidad y términos — LosPerris Help',
  description: 'Política de privacidad y términos de uso del bot y del panel LosPerris Help.',
};

export default function LegalPage() {
  return <LegalContent />;
}
