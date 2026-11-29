import type { BusinessCard, TemplateId } from '@smartcard/shared';
import React from 'react';
import { ModernWaveCardView } from './ModernWaveCardView';

export interface TemplateComponentProps {
  card: BusinessCard;
  publicUrl: string;
  previewMode?: boolean;
}

/** 1. Classic Professional (Royal Blue & Sapphire Wave) */
export function ClassicProfessionalTemplate(props: TemplateComponentProps) {
  return <ModernWaveCardView {...props} themeVariant="blue" />;
}

/** 2. Premium Business (Champagne Gold Executive Wave) */
export function PremiumBusinessTemplate(props: TemplateComponentProps) {
  return <ModernWaveCardView {...props} themeVariant="gold" />;
}

/** 3. Corporate (Crisp Enterprise Teal & Mint Wave) */
export function CorporateTemplate(props: TemplateComponentProps) {
  return <ModernWaveCardView {...props} themeVariant="teal" />;
}

/** 4. Creative Portfolio (Modern Iris & Lavender Wave) */
export function CreativePortfolioTemplate(props: TemplateComponentProps) {
  return <ModernWaveCardView {...props} themeVariant="violet" />;
}

/** 5. Real Estate (Luxury Warm Gold Wave) */
export function RealEstateTemplate(props: TemplateComponentProps) {
  return <ModernWaveCardView {...props} themeVariant="gold" />;
}

/** 6. Healthcare (Fresh Clinical Teal Wave) */
export function HealthcareTemplate(props: TemplateComponentProps) {
  return <ModernWaveCardView {...props} themeVariant="teal" />;
}

/** 7. Restaurant (Warm Amber & Gold Wave) */
export function RestaurantTemplate(props: TemplateComponentProps) {
  return <ModernWaveCardView {...props} themeVariant="gold" />;
}

/** 8. Freelancer (Modern Tech Blue Wave) */
export function FreelancerTemplate(props: TemplateComponentProps) {
  return <ModernWaveCardView {...props} themeVariant="blue" />;
}
