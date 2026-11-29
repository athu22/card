import {
  DEFAULT_VISIBLE_SECTIONS,
  getTemplateById,
  type BusinessCard,
  type CardFormValues,
} from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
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

  const coverUri = card.cover_url?.trim() || '';
  const avatarUri = card.avatar_url?.trim() || '';
  const logoUri = card.logo_url?.trim() || '';

  const [coverError, setCoverError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    setCoverError(false);
  }, [coverUri]);

  useEffect(() => {
    setAvatarError(false);
  }, [avatarUri]);

  useEffect(() => {
    setLogoError(false);
  }, [logoUri]);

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
      <View className="relative w-full overflow-hidden">
        {coverUri && !coverError ? (
          <Image
            key={coverUri}
            source={{ uri: coverUri }}
            style={{ width: '100%', height: 120, backgroundColor: `${accent}20` }}
            resizeMode="cover"
            onError={() => setCoverError(true)}
          />
        ) : (
          <View style={{ backgroundColor: accent, height: 96, width: '100%' }} className="opacity-90" />
        )}
        {/* Subtle scrim overlay so the avatar pops crisply */}
        {coverUri && !coverError ? (
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 48,
              backgroundColor: 'rgba(0,0,0,0.3)',
            }}
          />
        ) : null}
        {/* Floating company logo on top right of banner */}
        {logoUri && !logoError ? (
          <View
            style={{
              position: 'absolute',
              top: 10,
              right: 12,
              borderRadius: 14,
              backgroundColor: 'rgba(255,255,255,0.95)',
              padding: 4,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.7)',
              elevation: 4,
              shadowColor: '#000',
              shadowOpacity: 0.15,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 2 },
            }}
          >
            <Image
              key={logoUri}
              source={{ uri: logoUri }}
              style={{ width: 32, height: 32, borderRadius: 10 }}
              resizeMode="contain"
              onError={() => setLogoError(true)}
            />
          </View>
        ) : null}
      </View>

      <View style={{ marginTop: -40, zIndex: 10, elevation: 5 }} className="px-5 pb-5">
        {/* Avatar + Template Badge */}
        <View
          className={
            isCenteredLayout
              ? 'items-center'
              : 'flex-row items-end justify-between'
          }
        >
          {avatarUri && !avatarError ? (
            <Image
              key={avatarUri}
              source={{ uri: avatarUri }}
              style={{
                width: 80,
                height: 80,
                borderRadius: isCenteredLayout ? 40 : 22,
                borderWidth: 4,
                borderColor: isDark ? '#18181b' : '#ffffff',
                backgroundColor: '#e2e8f0',
                elevation: 6,
                shadowColor: '#000',
                shadowOpacity: 0.25,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 4 },
              }}
              resizeMode="cover"
              onError={() => setAvatarError(true)}
            />
          ) : (
            <View
              style={{
                backgroundColor: accent,
                width: 80,
                height: 80,
                borderRadius: isCenteredLayout ? 40 : 22,
                borderWidth: 4,
                borderColor: isDark ? '#18181b' : '#ffffff',
                elevation: 6,
                shadowColor: '#000',
                shadowOpacity: 0.25,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 4 },
              }}
              className="items-center justify-center"
            >
              <Text className="text-xl font-bold text-white">{initials || 'SC'}</Text>
            </View>
          )}

          {!isCenteredLayout ? (
            <View
              style={{ backgroundColor: `${accent}20` }}
              className="rounded-full px-3 py-1"
            >
              <Text style={{ color: accent }} className="text-[11px] font-semibold">
                {tpl.name}
              </Text>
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
