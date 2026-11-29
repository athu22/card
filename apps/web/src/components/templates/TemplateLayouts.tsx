import type { BusinessCard, TemplateId } from '@smartcard/shared';
import {
  Building2,
  ChefHat,
  Code2,
  Crown,
  MapPin,
  Palette,
  Stethoscope,
} from 'lucide-react';
import React from 'react';
import { PublicCardActions } from '../PublicCardActions';
import { CardCoverBanner, CardLogoImage } from './CardMedia';
import {
  CardAvatar,
  CardIdentityBlock,
  ContactDetailsBlock,
  ServicesBlock,
  SocialLinksBlock,
  TemplateFooter,
  getResolvedSections,
  type BlockTheme,
} from './CardSharedBlocks';
import {
  WEB_TEMPLATE_STYLES,
  getButtonRadiusClass,
  getFontClass,
} from './templateConfig';

export interface TemplateComponentProps {
  card: BusinessCard;
  publicUrl: string;
  previewMode?: boolean;
}

function buildContext(card: BusinessCard, templateId: TemplateId) {
  const style = WEB_TEMPLATE_STYLES[templateId];
  const fontClass = getFontClass(card.font_family);
  const buttonRadiusClass = getButtonRadiusClass(card.button_style);
  const sections = getResolvedSections(card);
  const accent = card.accent_color || '#2563EB';
  const blockTheme: BlockTheme = {
    surfaceClass: style.surfaceClass,
    headingClass: style.headingClass,
    textClass: style.textClass,
    mutedClass: style.mutedClass,
    chipClass: style.chipClass,
    accentColor: accent,
    buttonRadiusClass,
    isDark: style.isDark,
  };
  return { style, fontClass, buttonRadiusClass, sections, accent, blockTheme };
}

/** 1. Classic Professional */
export function ClassicProfessionalTemplate({
  card,
  publicUrl,
  previewMode,
}: TemplateComponentProps) {
  const { style, fontClass, sections, accent, blockTheme } = buildContext(
    card,
    'classic-professional'
  );

  return (
    <div className={`min-h-screen px-3 py-4 sm:px-4 sm:py-10 ${style.pageBg} ${fontClass}`}>
      <main className={`mx-auto w-full max-w-md sm:max-w-lg overflow-hidden rounded-[2rem] sm:rounded-[2.25rem] ${style.cardShell}`}>
        <div className="relative">
          <CardCoverBanner
            coverUrl={card.cover_url}
            alt={`${card.full_name} cover`}
            imageClassName="h-48 sm:h-52 w-full object-cover"
            fallbackStyle={{ background: `linear-gradient(135deg, ${accent} 0%, ${accent}cc 100%)` }}
            fallbackClassName="h-40 sm:h-44 w-full"
          />

          {card.logo_url ? (
            <div className="absolute right-4 top-4 z-20">
              <CardLogoImage
                logoUrl={card.logo_url}
                alt={card.company || 'Company Logo'}
                className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl border border-white/60 bg-white/95 object-contain p-1.5 shadow-lg backdrop-blur-md ring-1 ring-black/5"
              />
            </div>
          ) : null}

          <div className="relative z-10 -mt-12 sm:-mt-14 flex items-end justify-between px-6">
            <CardAvatar card={card} accent={accent} isDark={false} shapeClass="rounded-3xl" />
          </div>
        </div>

        <div className="space-y-6 px-6 pb-8 pt-4">
          <CardIdentityBlock card={card} theme={blockTheme} showAbout={sections.about} />
          <div className="border-t border-slate-100" />
          <PublicCardActions
            card={card}
            publicUrl={publicUrl}
            isDark={false}
            buttonStyle={card.button_style}
            showInquiry={sections.inquiry}
            previewMode={previewMode}
          />
          <ContactDetailsBlock
            card={card}
            theme={blockTheme}
            showContact={sections.contact}
            showMap={sections.map}
          />
          {sections.services ? <ServicesBlock card={card} theme={blockTheme} /> : null}
          {sections.social ? <SocialLinksBlock card={card} theme={blockTheme} /> : null}
          <TemplateFooter isDark={false} />
        </div>
      </main>
    </div>
  );
}

/** 2. Premium Business */
export function PremiumBusinessTemplate({
  card,
  publicUrl,
  previewMode,
}: TemplateComponentProps) {
  const { style, fontClass, sections, accent, blockTheme } = buildContext(
    card,
    'premium-business'
  );

  return (
    <div className={`min-h-screen px-3 py-4 sm:px-4 sm:py-10 ${style.pageBg} ${fontClass}`}>
      <main className={`mx-auto w-full max-w-md sm:max-w-lg overflow-hidden rounded-[2rem] sm:rounded-[2.25rem] ${style.cardShell}`}>
        <div className="relative">
          <CardCoverBanner
            coverUrl={card.cover_url}
            alt={`${card.full_name} cover`}
            imageClassName="h-48 sm:h-52 w-full object-cover opacity-90"
            fallbackStyle={{
              background: `linear-gradient(135deg, #09090b 0%, ${accent}55 55%, #18181b 100%)`,
            }}
            fallbackClassName="h-40 sm:h-44 w-full"
          />
          {card.logo_url ? (
            <div className="absolute left-4 top-4 z-20">
              <CardLogoImage
                logoUrl={card.logo_url}
                alt={card.company || 'Company Logo'}
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl border border-amber-500/30 bg-zinc-900/90 object-contain p-1.5 shadow-lg backdrop-blur-md ring-1 ring-amber-400/20"
              />
            </div>
          ) : null}
          <div className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-zinc-950/80 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-300 backdrop-blur-sm">
            <Crown className="h-3 w-3" />
            Executive
          </div>
          <div className="relative z-10 -mt-12 sm:-mt-14 flex justify-center px-6">
            <CardAvatar
              card={card}
              accent={accent}
              isDark
              shapeClass="rounded-full"
              ringClass="border-4 border-zinc-900 ring-2 ring-amber-400/50 shadow-2xl"
            />
          </div>
        </div>

        <div className="space-y-6 px-6 pb-8 pt-4">
          <CardIdentityBlock
            card={card}
            theme={blockTheme}
            centered
            eyebrow={card.company || 'Executive Leadership'}
            showAbout={sections.about}
          />
          <div className="mx-auto h-px w-24 bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />
          <PublicCardActions
            card={card}
            publicUrl={publicUrl}
            isDark
            buttonStyle={card.button_style}
            showInquiry={sections.inquiry}
            previewMode={previewMode}
          />
          <ContactDetailsBlock
            card={card}
            theme={blockTheme}
            showContact={sections.contact}
            showMap={sections.map}
          />
          {sections.services ? (
            <ServicesBlock
              card={card}
              theme={blockTheme}
              title="Areas of Expertise"
              layout="grid"
            />
          ) : null}
          {sections.social ? <SocialLinksBlock card={card} theme={blockTheme} /> : null}
          <TemplateFooter isDark />
        </div>
      </main>
    </div>
  );
}

/** 3. Corporate */
export function CorporateTemplate({
  card,
  publicUrl,
  previewMode,
}: TemplateComponentProps) {
  const { style, fontClass, sections, accent, blockTheme } = buildContext(card, 'corporate');

  return (
    <div className={`min-h-screen px-3 py-4 sm:px-4 sm:py-10 ${style.pageBg} ${fontClass}`}>
      <main className={`mx-auto w-full max-w-md sm:max-w-lg overflow-hidden rounded-2xl sm:rounded-3xl ${style.cardShell}`}>
        {/* Enterprise top bar */}
        <div
          style={{ borderBottomColor: `${accent}30` }}
          className="flex items-center justify-between border-b bg-slate-900 px-6 py-3.5 text-white"
        >
          <div className="flex items-center gap-2.5 truncate">
            {card.logo_url ? (
              <img
                src={card.logo_url}
                alt={card.company || 'Company Logo'}
                className="h-7 w-7 rounded-md bg-white object-contain p-0.5"
              />
            ) : (
              <Building2 className="h-4 w-4 text-blue-300" />
            )}
            <span className="truncate text-xs font-bold uppercase tracking-wider text-slate-100">
              {card.company || 'Enterprise Profile'}
            </span>
          </div>
          <span
            style={{ backgroundColor: accent }}
            className="rounded px-2 py-0.5 text-[10px] font-bold uppercase text-white"
          >
            Verified
          </span>
        </div>

        <div className="relative">
          <CardCoverBanner
            coverUrl={card.cover_url}
            alt={`${card.full_name} cover`}
            imageClassName="h-40 sm:h-44 w-full object-cover"
            fallbackStyle={{ background: `linear-gradient(120deg, #0f172a 0%, ${accent} 100%)` }}
            fallbackClassName="h-32 sm:h-36 w-full"
          />
          <div className="relative z-10 -mt-12 sm:-mt-14 flex items-end justify-between px-6">
            <CardAvatar card={card} accent={accent} isDark={false} shapeClass="rounded-2xl" />
          </div>
        </div>

        <div className="space-y-6 px-6 pb-8 pt-4">
          <CardIdentityBlock card={card} theme={blockTheme} showAbout={sections.about} />
          <PublicCardActions
            card={card}
            publicUrl={publicUrl}
            isDark={false}
            buttonStyle={card.button_style}
            showInquiry={sections.inquiry}
            previewMode={previewMode}
          />
          <ContactDetailsBlock
            card={card}
            theme={blockTheme}
            showContact={sections.contact}
            showMap={sections.map}
            columns={2}
          />
          {sections.services ? (
            <ServicesBlock
              card={card}
              theme={blockTheme}
              title="Enterprise Solutions"
              layout="grid"
            />
          ) : null}
          {sections.social ? <SocialLinksBlock card={card} theme={blockTheme} /> : null}
          <TemplateFooter isDark={false} />
        </div>
      </main>
    </div>
  );
}

/** 4. Creative Portfolio */
export function CreativePortfolioTemplate({
  card,
  publicUrl,
  previewMode,
}: TemplateComponentProps) {
  const { style, fontClass, sections, accent, blockTheme } = buildContext(
    card,
    'creative-portfolio'
  );

  return (
    <div className={`min-h-screen px-3 py-4 sm:px-4 sm:py-10 ${style.pageBg} ${fontClass}`}>
      <main className={`mx-auto w-full max-w-md sm:max-w-lg overflow-hidden rounded-[2rem] sm:rounded-[2.25rem] ${style.cardShell}`}>
        <div className="relative">
          <CardCoverBanner
            coverUrl={card.cover_url}
            alt={`${card.full_name} cover`}
            imageClassName="h-48 sm:h-52 w-full object-cover"
            fallbackStyle={{
              background: `linear-gradient(125deg, ${accent} 0%, #2563EB 55%, #EC4899 100%)`,
            }}
            fallbackClassName="h-40 sm:h-44 w-full"
          />
          <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-indigo-950 shadow-sm backdrop-blur-sm">
            <Palette className="h-3.5 w-3.5" style={{ color: accent }} />
            {card.business_category || 'Creative Studio'}
          </div>
          {card.logo_url ? (
            <div className="absolute right-4 top-4 z-20">
              <CardLogoImage
                logoUrl={card.logo_url}
                alt={card.company || 'Studio Logo'}
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl border border-violet-200 bg-white/95 object-contain p-1.5 shadow-lg backdrop-blur-md ring-1 ring-black/5"
              />
            </div>
          ) : null}
          <div className="relative z-10 -mt-12 sm:-mt-14 flex items-end justify-between px-6">
            <CardAvatar
              card={card}
              accent={accent}
              isDark={false}
              shapeClass="rounded-3xl"
            />
          </div>
        </div>

        <div className="space-y-6 px-6 pb-8 pt-4">
          <CardIdentityBlock card={card} theme={blockTheme} showAbout={sections.about} />
          <PublicCardActions
            card={card}
            publicUrl={publicUrl}
            isDark={false}
            buttonStyle={card.button_style}
            showInquiry={sections.inquiry}
            previewMode={previewMode}
          />
          {sections.services ? (
            <ServicesBlock
              card={card}
              theme={blockTheme}
              title="Featured Capabilities"
              layout="grid"
            />
          ) : null}
          <ContactDetailsBlock
            card={card}
            theme={blockTheme}
            showContact={sections.contact}
            showMap={sections.map}
          />
          {sections.social ? <SocialLinksBlock card={card} theme={blockTheme} /> : null}
          <TemplateFooter isDark={false} />
        </div>
      </main>
    </div>
  );
}

/** 5. Real Estate */
export function RealEstateTemplate({
  card,
  publicUrl,
  previewMode,
}: TemplateComponentProps) {
  const { style, fontClass, sections, accent, blockTheme, buttonRadiusClass } = buildContext(
    card,
    'real-estate'
  );

  return (
    <div className={`min-h-screen px-3 py-4 sm:px-4 sm:py-10 ${style.pageBg} ${fontClass}`}>
      <main className={`mx-auto w-full max-w-md sm:max-w-lg overflow-hidden rounded-3xl ${style.cardShell}`}>
        <div className="relative">
          <CardCoverBanner
            coverUrl={card.cover_url}
            alt={`${card.full_name} cover`}
            imageClassName="h-52 sm:h-56 w-full object-cover"
            fallbackStyle={{
              background: `linear-gradient(135deg, #292524 0%, ${accent} 100%)`,
            }}
            fallbackClassName="h-44 sm:h-48 w-full"
          />
          {card.logo_url ? (
            <div className="absolute right-4 top-4 z-20">
              <CardLogoImage
                logoUrl={card.logo_url}
                alt={card.company || 'Agency Logo'}
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl border border-stone-200 bg-white/95 object-contain p-1.5 shadow-lg backdrop-blur-md ring-1 ring-black/5"
              />
            </div>
          ) : null}
          {card.address ? (
            <div className="absolute bottom-3 right-3 inline-flex max-w-[70%] items-center gap-1 rounded-full bg-stone-950/75 px-3 py-1 text-[11px] font-medium text-stone-100 backdrop-blur-sm">
              <MapPin className="h-3 w-3 shrink-0 text-amber-300" />
              <span className="truncate">{card.address}</span>
            </div>
          ) : null}
          <div className="relative z-10 -mt-12 sm:-mt-14 flex items-end justify-between px-6">
            <CardAvatar card={card} accent={accent} isDark={false} shapeClass="rounded-2xl" />
          </div>
        </div>

        <div className="space-y-6 px-6 pb-8 pt-4">
          <CardIdentityBlock
            card={card}
            theme={blockTheme}
            eyebrow={card.company || 'Real Estate & Property'}
            showAbout={sections.about}
          />
          <PublicCardActions
            card={card}
            publicUrl={publicUrl}
            isDark={false}
            buttonStyle={card.button_style}
            showInquiry={sections.inquiry}
            previewMode={previewMode}
          />
          {sections.services ? (
            <ServicesBlock
              card={card}
              theme={blockTheme}
              title="Property Services & Specialties"
              layout="grid"
            />
          ) : null}
          <ContactDetailsBlock
            card={card}
            theme={blockTheme}
            showContact={sections.contact}
            showMap={sections.map}
            title="Office & Site Visits"
          />
          {sections.social ? <SocialLinksBlock card={card} theme={blockTheme} /> : null}
          <div
            className={`border px-4 py-3 text-xs ${buttonRadiusClass} ${style.surfaceClass} ${style.mutedClass}`}
          >
            Schedule a property tour or request floor plans via WhatsApp or Inquiry above.
          </div>
          <TemplateFooter isDark={false} />
        </div>
      </main>
    </div>
  );
}

/** 6. Healthcare */
export function HealthcareTemplate({
  card,
  publicUrl,
  previewMode,
}: TemplateComponentProps) {
  const { style, fontClass, sections, accent, blockTheme } = buildContext(
    card,
    'healthcare'
  );

  return (
    <div className={`min-h-screen px-3 py-4 sm:px-4 sm:py-10 ${style.pageBg} ${fontClass}`}>
      <main className={`mx-auto w-full max-w-md sm:max-w-lg overflow-hidden rounded-[2rem] sm:rounded-[2.25rem] ${style.cardShell}`}>
        <div className="relative">
          <CardCoverBanner
            coverUrl={card.cover_url}
            alt={`${card.full_name} clinic`}
            imageClassName="h-48 sm:h-52 w-full object-cover"
            fallbackStyle={{
              background: `linear-gradient(135deg, ${accent} 0%, #0f766e 100%)`,
            }}
            fallbackClassName="h-40 sm:h-44 w-full"
          />
          <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-teal-900 shadow-sm backdrop-blur-sm">
            <Stethoscope className="h-3.5 w-3.5" style={{ color: accent }} />
            Patient Care & Practice
          </div>
          {card.logo_url ? (
            <div className="absolute right-4 top-4 z-20">
              <CardLogoImage
                logoUrl={card.logo_url}
                alt={card.company || 'Clinic Logo'}
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl border border-teal-200 bg-white/95 object-contain p-1.5 shadow-lg backdrop-blur-md ring-1 ring-black/5"
              />
            </div>
          ) : null}
          <div className="relative z-10 -mt-12 sm:-mt-14 flex justify-center px-6">
            <CardAvatar card={card} accent={accent} isDark={false} shapeClass="rounded-full" />
          </div>
        </div>

        <div className="space-y-6 px-6 pb-8 pt-4">
          <CardIdentityBlock
            card={card}
            theme={blockTheme}
            centered
            showAbout={sections.about}
          />
          <PublicCardActions
            card={card}
            publicUrl={publicUrl}
            isDark={false}
            buttonStyle={card.button_style}
            showInquiry={sections.inquiry}
            previewMode={previewMode}
          />
          {sections.services ? (
            <ServicesBlock
              card={card}
              theme={blockTheme}
              title="Treatments & Care Services"
              layout="grid"
            />
          ) : null}
          <ContactDetailsBlock
            card={card}
            theme={blockTheme}
            showContact={sections.contact}
            showMap={sections.map}
            title="Clinic & Appointments"
          />
          {sections.social ? <SocialLinksBlock card={card} theme={blockTheme} /> : null}
          <TemplateFooter isDark={false} />
        </div>
      </main>
    </div>
  );
}

/** 7. Restaurant */
export function RestaurantTemplate({
  card,
  publicUrl,
  previewMode,
}: TemplateComponentProps) {
  const { style, fontClass, sections, accent, blockTheme } = buildContext(
    card,
    'restaurant'
  );

  return (
    <div className={`min-h-screen px-3 py-4 sm:px-4 sm:py-10 ${style.pageBg} ${fontClass}`}>
      <main className={`mx-auto w-full max-w-md sm:max-w-lg overflow-hidden rounded-[2rem] sm:rounded-[2.25rem] ${style.cardShell}`}>
        <div className="relative">
          <CardCoverBanner
            coverUrl={card.cover_url}
            alt={`${card.full_name} restaurant`}
            imageClassName="h-48 sm:h-52 w-full object-cover"
            fallbackStyle={{
              background: `linear-gradient(135deg, #1c1917 0%, ${accent}aa 100%)`,
            }}
            fallbackClassName="h-40 sm:h-44 w-full"
          />
          <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-stone-950/80 px-3 py-1 text-[11px] font-bold text-orange-200 backdrop-blur-sm">
            <ChefHat className="h-3.5 w-3.5 text-orange-400" />
            Dining & Hospitality
          </div>
          {card.logo_url ? (
            <div className="absolute right-4 top-4 z-20">
              <CardLogoImage
                logoUrl={card.logo_url}
                alt={card.company || 'Restaurant Logo'}
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl border border-orange-500/30 bg-stone-900/90 object-contain p-1.5 shadow-lg backdrop-blur-md ring-1 ring-orange-400/20"
              />
            </div>
          ) : null}
          <div className="relative z-10 -mt-12 sm:-mt-14 flex justify-center px-6">
            <CardAvatar
              card={card}
              accent={accent}
              isDark
              shapeClass="rounded-full"
              ringClass="border-4 border-stone-900 ring-2 ring-orange-500/40 shadow-2xl"
            />
          </div>
        </div>

        <div className="space-y-6 px-6 pb-8 pt-4">
          <CardIdentityBlock
            card={card}
            theme={blockTheme}
            centered
            eyebrow={card.company || 'Kitchen & Reservations'}
            showAbout={sections.about}
          />
          <PublicCardActions
            card={card}
            publicUrl={publicUrl}
            isDark
            buttonStyle={card.button_style}
            showInquiry={sections.inquiry}
            previewMode={previewMode}
          />
          {sections.services ? (
            <ServicesBlock
              card={card}
              theme={blockTheme}
              title="Signature Menu & Offerings"
            />
          ) : null}
          <ContactDetailsBlock
            card={card}
            theme={blockTheme}
            showContact={sections.contact}
            showMap={sections.map}
            title="Visit & Reservations"
          />
          {sections.social ? <SocialLinksBlock card={card} theme={blockTheme} /> : null}
          <TemplateFooter isDark />
        </div>
      </main>
    </div>
  );
}

/** 8. Freelancer */
export function FreelancerTemplate({
  card,
  publicUrl,
  previewMode,
}: TemplateComponentProps) {
  const { style, fontClass, sections, accent, blockTheme } = buildContext(
    card,
    'freelancer'
  );

  return (
    <div className={`min-h-screen px-3 py-4 sm:px-4 sm:py-10 ${style.pageBg} ${fontClass}`}>
      <main className={`mx-auto w-full max-w-md sm:max-w-lg overflow-hidden rounded-3xl ${style.cardShell}`}>
        <div className="relative">
          <CardCoverBanner
            coverUrl={card.cover_url}
            alt={`${card.full_name} cover`}
            imageClassName="h-48 sm:h-52 w-full object-cover"
            fallbackStyle={{
              background: `radial-gradient(circle at top right, ${accent}66, #0f172a 70%)`,
            }}
            fallbackClassName="h-40 sm:h-44 w-full"
          />
          {card.logo_url ? (
            <div className="absolute left-4 top-4 z-20">
              <CardLogoImage
                logoUrl={card.logo_url}
                alt={card.company || 'Brand Logo'}
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl border border-slate-700 bg-slate-900/90 object-contain p-1.5 shadow-lg backdrop-blur-md ring-1 ring-sky-400/20"
              />
            </div>
          ) : null}
          <div className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-slate-950/75 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-300 backdrop-blur-sm">
            <Code2 className="h-3.5 w-3.5" />
            Available for Work
          </div>
          <div className="relative z-10 -mt-12 sm:-mt-14 flex items-end justify-between px-6">
            <CardAvatar
              card={card}
              accent={accent}
              isDark
              ringClass="border-4 border-slate-900 shadow-2xl ring-1 ring-white/10"
              shapeClass="rounded-3xl"
            />
          </div>
        </div>

        <div className="space-y-6 px-6 pb-8 pt-4">
          <CardIdentityBlock card={card} theme={blockTheme} showAbout={sections.about} />
          <PublicCardActions
            card={card}
            publicUrl={publicUrl}
            isDark
            buttonStyle={card.button_style}
            showInquiry={sections.inquiry}
            previewMode={previewMode}
          />
          {sections.services ? (
            <ServicesBlock
              card={card}
              theme={blockTheme}
              title="Skills & Services"
            />
          ) : null}
          <ContactDetailsBlock
            card={card}
            theme={blockTheme}
            showContact={sections.contact}
            showMap={sections.map}
            columns={2}
          />
          {sections.social ? (
            <SocialLinksBlock
              card={card}
              theme={blockTheme}
              title="Links & Booking"
            />
          ) : null}
          <TemplateFooter isDark />
        </div>
      </main>
    </div>
  );
}
