import { normalizeTemplateId, type BusinessCard, type TemplateId } from '@smartcard/shared';
import React from 'react';
import {
  ClassicProfessionalTemplate,
  CorporateTemplate,
  CreativePortfolioTemplate,
  FreelancerTemplate,
  HealthcareTemplate,
  PremiumBusinessTemplate,
  RealEstateTemplate,
  RestaurantTemplate,
  type TemplateComponentProps,
} from './TemplateLayouts';

const TEMPLATE_COMPONENTS: Record<
  TemplateId,
  React.ComponentType<TemplateComponentProps>
> = {
  'classic-professional': ClassicProfessionalTemplate,
  'premium-business': PremiumBusinessTemplate,
  corporate: CorporateTemplate,
  'creative-portfolio': CreativePortfolioTemplate,
  'real-estate': RealEstateTemplate,
  healthcare: HealthcareTemplate,
  restaurant: RestaurantTemplate,
  freelancer: FreelancerTemplate,
};

export function TemplateRenderer({
  card,
  publicUrl,
  previewMode = false,
}: {
  card: BusinessCard;
  publicUrl: string;
  previewMode?: boolean;
}) {
  const templateId = normalizeTemplateId(card.template_id);
  const TemplateComponent = TEMPLATE_COMPONENTS[templateId];
  return (
    <TemplateComponent
      card={card}
      publicUrl={publicUrl}
      previewMode={previewMode}
    />
  );
}
