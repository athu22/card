import {
  DEFAULT_VISIBLE_SECTIONS,
  getTemplateById,
  type BusinessCard,
  type CardFormValues,
} from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, Platform, Text, View } from 'react-native';

type PreviewInput = Pick<
  BusinessCard | CardFormValues,
  | 'template_id'
  | 'full_name'
  | 'job_title'
  | 'company'
  | 'business_category'
  | 'tagline'
  | 'bio'
  | 'email'
  | 'phone'
  | 'whatsapp'
  | 'website'
  | 'address'
  | 'google_maps_url'
  | 'avatar_url'
  | 'cover_url'
  | 'logo_url'
  | 'accent_color'
  | 'font_family'
  | 'button_style'
  | 'visible_sections'
  | 'social_links'
  | 'services'
>;

export function CardPreview({ card }: { card: PreviewInput }) {
  const tpl = getTemplateById(card.template_id);
  const accent = card.accent_color || tpl.previewAccent;
  const isDark = tpl.isDark;
  const sections = {
    ...DEFAULT_VISIBLE_SECTIONS,
    ...(card.visible_sections || {}),
  };

  const fontFamily =
    card.font_family === 'serif'
      ? Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' })
      : card.font_family === 'mono'
      ? Platform.select({ ios: 'Courier', android: 'monospace', default: 'monospace' })
      : undefined;

  const buttonRadiusClass =
    card.button_style === 'pill'
      ? 'rounded-full'
      : card.button_style === 'sharp'
      ? 'rounded-md'
      : 'rounded-xl';

  const isOutlineButton = card.button_style === 'outline';

  const initials = (card.full_name || 'Your Name')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const isCenteredLayout =
    tpl.layoutVariant === 'executive' ||
    tpl.layoutVariant === 'restaurant' ||
    tpl.layoutVariant === 'healthcare';

  const socialPills = [
    card.social_links?.instagram ? { name: 'logo-instagram' as const, label: 'Instagram' } : null,
    card.social_links?.facebook ? { name: 'logo-facebook' as const, label: 'Facebook' } : null,
    card.social_links?.linkedin ? { name: 'logo-linkedin' as const, label: 'LinkedIn' } : null,
    card.social_links?.youtube ? { name: 'logo-youtube' as const, label: 'YouTube' } : null,
    card.social_links?.twitter ? { name: 'logo-twitter' as const, label: 'X / Twitter' } : null,
    card.social_links?.github ? { name: 'logo-github' as const, label: 'GitHub' } : null,
    card.social_links?.calendly ? { name: 'calendar-outline' as const, label: 'Booking' } : null,
  ].filter(Boolean) as Array<{ name: keyof typeof Ionicons.glyphMap; label: string }>;

  return (
    <View
      style={{ backgroundColor: tpl.previewBg }}
      className="overflow-hidden rounded-3xl border border-slate-200 shadow-sm"
    >
      {tpl.layoutVariant === 'corporate' ? (
        <View className="flex-row items-center justify-between bg-slate-900 px-4 py-2.5">
          <Text className="text-[10px] font-bold uppercase tracking-wider text-slate-100" numberOfLines={1}>
            {card.company || 'Enterprise Profile'}
          </Text>
          <View style={{ backgroundColor: accent }} className="rounded px-2 py-0.5">
            <Text className="text-[9px] font-bold uppercase text-white">Verified</Text>
          </View>
        </View>
      ) : null}

      {/* Cover banner */}
      {card.cover_url ? (
        <Image
          key={card.cover_url}
          source={{ uri: card.cover_url }}
          style={{ width: '100%', height: 112 }}
          resizeMode="cover"
        />
      ) : (
        <View style={{ backgroundColor: accent, height: 84, width: '100%' }} className="opacity-90" />
      )}

      <View style={{ marginTop: -40, zIndex: 10, elevation: 4 }} className="px-5 pb-5">
        {/* Avatar + Logo */}
        <View
          className={
            isCenteredLayout
              ? 'items-center'
              : 'flex-row items-end justify-between'
          }
        >
          {card.avatar_url ? (
            <Image
              key={card.avatar_url}
              source={{ uri: card.avatar_url }}
              style={{
                width: 80,
                height: 80,
                borderRadius: isCenteredLayout ? 40 : 16,
                borderWidth: 4,
                borderColor: isDark ? '#18181b' : '#ffffff',
                backgroundColor: '#e2e8f0',
              }}
              resizeMode="cover"
            />
          ) : (
            <View
              style={{
                backgroundColor: accent,
                width: 80,
                height: 80,
                borderRadius: isCenteredLayout ? 40 : 16,
                borderWidth: 4,
                borderColor: isDark ? '#18181b' : '#ffffff',
              }}
              className="items-center justify-center"
            >
              <Text className="text-xl font-bold text-white">{initials || 'SC'}</Text>
            </View>
          )}

          {!isCenteredLayout ? (
            <View className="flex-row items-center gap-2">
              {card.logo_url ? (
                <Image
                  key={card.logo_url}
                  source={{ uri: card.logo_url }}
                  style={{ width: 40, height: 40, borderRadius: 12 }}
                  className="border border-slate-200 bg-white"
                  resizeMode="contain"
                />
              ) : null}
              <View
                style={{ backgroundColor: `${accent}20` }}
                className="rounded-full px-3 py-1"
              >
                <Text style={{ color: accent }} className="text-[11px] font-semibold">
                  {tpl.name}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Identity */}
        <Text
          style={{ color: tpl.previewText, fontFamily }}
          className={`mt-3 text-xl font-bold ${isCenteredLayout ? 'text-center' : ''}`}
        >
          {card.full_name || 'Your Full Name'}
        </Text>
        <Text
          style={{ color: accent, fontFamily }}
          className={`mt-0.5 text-sm font-semibold ${isCenteredLayout ? 'text-center' : ''}`}
        >
          {card.job_title || 'Designation'}
          {card.company ? ` • ${card.company}` : ''}
        </Text>
        {card.business_category ? (
          <View
            style={{ backgroundColor: `${accent}18` }}
            className={`mt-1.5 rounded-full px-2.5 py-0.5 ${
              isCenteredLayout ? 'self-center' : 'self-start'
            }`}
          >
            <Text style={{ color: accent }} className="text-[10px] font-bold">
              {card.business_category}
            </Text>
          </View>
        ) : null}

        {sections.about && card.bio ? (
          <Text
            style={{ color: isDark ? '#94a3b8' : '#475569', fontFamily }}
            className={`mt-3 text-xs leading-5 ${isCenteredLayout ? 'text-center' : ''}`}
            numberOfLines={3}
          >
            {card.bio}
          </Text>
        ) : null}

        {/* Action pills */}
        <View className="mt-4 flex-row gap-2">
          <View
            style={
              isOutlineButton
                ? { borderColor: accent, borderWidth: 1.5, backgroundColor: 'transparent' }
                : { backgroundColor: accent }
            }
            className={`flex-1 flex-row items-center justify-center py-2.5 ${buttonRadiusClass}`}
          >
            <Ionicons
              name="person-add-outline"
              size={14}
              color={isOutlineButton ? accent : '#ffffff'}
            />
            <Text
              style={{ color: isOutlineButton ? accent : '#ffffff' }}
              className="ml-1.5 text-xs font-semibold"
            >
              Save Contact
            </Text>
          </View>
          <View
            style={
              isOutlineButton
                ? { borderColor: '#059669', borderWidth: 1.5, backgroundColor: 'transparent' }
                : { backgroundColor: '#059669' }
            }
            className={`flex-1 flex-row items-center justify-center py-2.5 ${buttonRadiusClass}`}
          >
            <Ionicons
              name="logo-whatsapp"
              size={14}
              color={isOutlineButton ? '#059669' : '#ffffff'}
            />
            <Text
              style={{ color: isOutlineButton ? '#059669' : '#ffffff' }}
              className="ml-1.5 text-xs font-semibold"
            >
              WhatsApp
            </Text>
          </View>
        </View>

        {/* Contact summary */}
        {sections.contact || sections.map ? (
          <View className="mt-4 gap-1.5">
            {sections.contact && card.phone ? (
              <View className="flex-row items-center">
                <Ionicons name="call-outline" size={13} color={accent} />
                <Text
                  style={{ color: isDark ? '#e2e8f0' : '#334155', fontFamily }}
                  className="ml-2 text-xs"
                >
                  {card.phone}
                </Text>
              </View>
            ) : null}
            {sections.contact && card.email ? (
              <View className="flex-row items-center">
                <Ionicons name="mail-outline" size={13} color={accent} />
                <Text
                  style={{ color: isDark ? '#e2e8f0' : '#334155', fontFamily }}
                  className="ml-2 text-xs"
                >
                  {card.email}
                </Text>
              </View>
            ) : null}
            {sections.contact && card.website ? (
              <View className="flex-row items-center">
                <Ionicons name="globe-outline" size={13} color={accent} />
                <Text
                  style={{ color: isDark ? '#e2e8f0' : '#334155', fontFamily }}
                  className="ml-2 text-xs"
                >
                  {card.website}
                </Text>
              </View>
            ) : null}
            {sections.map && (card.address || card.google_maps_url) ? (
              <View className="flex-row items-center">
                <Ionicons name="location-outline" size={13} color={accent} />
                <Text
                  style={{ color: isDark ? '#e2e8f0' : '#334155', fontFamily }}
                  className="ml-2 flex-1 text-xs"
                  numberOfLines={1}
                >
                  {card.address || 'Google Maps Location Linked'}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Services chips */}
        {sections.services && card.services && card.services.length > 0 ? (
          <View className="mt-4 flex-row flex-wrap gap-1.5">
            {card.services.slice(0, 6).map((service, idx) => (
              <View
                key={`${service}-${idx}`}
                style={{
                  borderColor: `${accent}40`,
                  backgroundColor: `${accent}14`,
                }}
                className={`border px-2.5 py-1 ${buttonRadiusClass}`}
              >
                <Text style={{ color: accent }} className="text-[11px] font-medium">
                  {service}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Social Media Icons */}
        {sections.social && socialPills.length > 0 ? (
          <View className="mt-4 flex-row flex-wrap gap-2">
            {socialPills.map((s) => (
              <View
                key={s.label}
                style={{ borderColor: `${accent}35` }}
                className={`flex-row items-center border px-2.5 py-1.5 ${buttonRadiusClass}`}
              >
                <Ionicons name={s.name} size={13} color={accent} />
                <Text
                  style={{ color: isDark ? '#e2e8f0' : '#334155' }}
                  className="ml-1 text-[11px] font-semibold"
                >
                  {s.label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}
