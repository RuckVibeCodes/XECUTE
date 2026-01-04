import { notFound } from 'next/navigation';
import { getPartnerView } from '@/lib/actions/partners';
import { PartnerViewClient } from './partner-view-client';

interface PartnerPageProps {
  params: Promise<{ code: string }>;
}

export default async function PartnerPage({ params }: PartnerPageProps) {
  const { code } = await params;
  const partnerData = await getPartnerView(code);

  if (!partnerData) {
    notFound();
  }

  return <PartnerViewClient data={partnerData} inviteCode={code} />;
}

export async function generateMetadata({ params }: PartnerPageProps) {
  const { code } = await params;
  const partnerData = await getPartnerView(code);

  if (!partnerData) {
    return {
      title: 'Partner View | XECUTE',
    };
  }

  return {
    title: `${partnerData.userName}'s Progress | XECUTE`,
    description: `Track ${partnerData.userName}'s execution score and streak`,
  };
}
