import {
  DEFAULT_VISIBLE_SECTIONS,
  getTemplateById,
  resolveCardGalleryUrls,
  resolveCardProducts,
  sanitizePublicCommunities,
  type BusinessCard,
  type CardFormValues,
} from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform, ScrollView, Text, View } from 'react-native';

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
  | 'gallery_urls'
  | 'accent_color'
  | 'font_family'
  | 'button_style'
  | 'visible_sections'
  | 'social_links'
  | 'services'
> & {
  communities_title?: string | null;
  communities_layout?: 'grid' | 'scroll';
  communities?: BusinessCard['communities'];
  products?: BusinessCard['products'];
};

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

  const gallery = resolveCardGalleryUrls(card);
  const galleryScrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);

  useEffect(() => {
    if (gallery.length <= 1) return;
    const timer = setInterval(() => {
      setActiveGalleryIdx((prev) => {
        const next = (prev + 1) % gallery.length;
        galleryScrollRef.current?.scrollTo({
          x: next * 160,
          animated: true,
        });
        return next;
      });
    }, 3000);
    return () => clearInterval(timer);
  }, [gallery.length]);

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
            style={{ width: '100%', height: 150, backgroundColor: `${accent}20` }}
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
        {/* Centered Avatar with Verified Badge */}
        <View className="items-center">
          <View className="relative">
            {avatarUri && !avatarError ? (
              <Image
                key={avatarUri}
                source={{ uri: avatarUri }}
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 24,
                  borderWidth: 4,
                  borderColor: '#ffffff',
                  backgroundColor: '#e2e8f0',
                  elevation: 6,
                  shadowColor: '#000',
                  shadowOpacity: 0.2,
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
                  width: 84,
                  height: 84,
                  borderRadius: 24,
                  borderWidth: 4,
                  borderColor: '#ffffff',
                  elevation: 6,
                  shadowColor: '#000',
                  shadowOpacity: 0.2,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 4 },
                }}
                className="items-center justify-center"
              >
                <Text className="text-xl font-bold text-white">{initials || 'SC'}</Text>
              </View>
            )}

            {/* Verified Checkmark Badge */}
            <View
              style={{ backgroundColor: accent }}
              className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full border-2 border-white items-center justify-center shadow-sm"
            >
              <Ionicons name="checkmark-sharp" size={12} color="#ffffff" />
            </View>
          </View>
        </View>

        {/* Identity */}
        <Text
          style={{ color: tpl.previewText, fontFamily }}
          className="mt-3 text-xl font-bold text-center"
        >
          {card.full_name || 'Your Full Name'}
        </Text>

        <View className="mt-1 items-center">
          <View style={{ backgroundColor: accent }} className="rounded-full px-3.5 py-0.5">
            <Text className="text-[11px] font-bold text-white">
              {card.job_title || 'Designation'}
            </Text>
          </View>
        </View>

        {card.company ? (
          <Text
            style={{ color: isDark ? '#e2e8f0' : '#1e293b' }}
            className="mt-2 text-center text-xs font-bold"
          >
            🏢 {card.company}
          </Text>
        ) : null}

        {card.business_category ? (
          <View className="mt-1.5 self-center rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5">
            <Text style={{ color: accent }} className="text-[10px] font-bold">
              {card.business_category}
            </Text>
          </View>
        ) : null}

        {sections.about && card.bio ? (
          <Text
            style={{ color: isDark ? '#94a3b8' : '#475569', fontFamily }}
            className="mt-2 text-center text-xs leading-5"
            numberOfLines={2}
          >
            {card.bio}
          </Text>
        ) : null}

        {/* 4 Quick Action Buttons */}
        <View className="mt-4 flex-row gap-2">
          <View className="flex-1 items-center justify-center rounded-2xl bg-emerald-600 py-2.5 shadow-sm">
            <Ionicons name="logo-whatsapp" size={16} color="#ffffff" />
            <Text className="mt-1 text-[10px] font-bold text-white">WhatsApp</Text>
          </View>

          <View style={{ backgroundColor: accent }} className="flex-1 items-center justify-center rounded-2xl py-2.5 shadow-sm">
            <Ionicons name="call" size={16} color="#ffffff" />
            <Text className="mt-1 text-[10px] font-bold text-white">Call Now</Text>
          </View>

          <View className="flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-white py-2.5 shadow-xs">
            <Ionicons name="person-add" size={16} color={accent} />
            <Text className="mt-1 text-[10px] font-bold text-slate-800">Save</Text>
          </View>

          <View className="flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-white py-2.5 shadow-xs">
            <Ionicons name="share-social" size={16} color={accent} />
            <Text className="mt-1 text-[10px] font-bold text-slate-800">Share</Text>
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

        {/* Our Products (with Photo) */}
        {(() => {
          const products = resolveCardProducts(card);
          if (products.length === 0) return null;
          return (
            <View className="mt-4">
              <View className="mb-2 flex-row items-center justify-between">
                <Text style={{ color: tpl.previewText }} className="text-xs font-bold">
                  Our Products
                </Text>
                <Text className="text-[10px] font-semibold text-slate-400">
                  {products.length}
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10 }}
              >
                {products.map((prod) => (
                  <View
                    key={prod.id}
                    style={{ width: 136 }}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <View className="h-24 w-full bg-slate-100 items-center justify-center">
                      {prod.photo_url ? (
                        <Image
                          source={{ uri: prod.photo_url }}
                          className="h-full w-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <Ionicons name="cube-outline" size={24} color="#94a3b8" />
                      )}
                    </View>
                    <View className="p-2">
                      <Text className="text-[11px] font-bold text-slate-900" numberOfLines={1}>
                        {prod.name}
                      </Text>
                      {prod.price ? (
                        <Text style={{ color: accent }} className="mt-0.5 text-[10px] font-bold">
                          {prod.price}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          );
        })()}

        {/* Gallery Slider (Auto-sliding) */}
        {gallery.length > 0 ? (
          <View className="mt-4">
            <View className="mb-2 flex-row items-center justify-between">
              <Text
                style={{ color: tpl.previewText }}
                className="text-xs font-bold"
              >
                Gallery
              </Text>
              <Text className="text-[10px] font-semibold text-slate-400">
                {activeGalleryIdx + 1}/{gallery.length}
              </Text>
            </View>
            <ScrollView
              ref={galleryScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10 }}
            >
              {gallery.map((uri, idx) => (
                <Image
                  key={`${uri}-${idx}`}
                  source={{ uri }}
                  style={{ width: 150, height: 105, borderRadius: 16 }}
                  className="border border-slate-200 bg-slate-100"
                  resizeMode="cover"
                />
              ))}
            </ScrollView>
            {gallery.length > 1 ? (
              <View className="mt-2 flex-row items-center justify-center gap-1">
                {gallery.map((_, idx) => (
                  <View
                    key={`gdot-${idx}`}
                    style={{
                      backgroundColor: idx === activeGalleryIdx ? accent : '#cbd5e1',
                      width: idx === activeGalleryIdx ? 14 : 6,
                      height: 6,
                      borderRadius: 3,
                    }}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Small Location Map Card */}
        {sections.map && (card.google_maps_url || card.address) ? (
          <View className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-[#eef2f6]">
            {/* Visual Mini Map Canvas */}
            <View style={{ height: 96, position: 'relative', overflow: 'hidden', backgroundColor: '#eef2f6' }}>
              {/* Map Park & Water Blocks */}
              <View
                style={{
                  position: 'absolute',
                  left: 14,
                  top: 10,
                  width: 72,
                  height: 36,
                  borderRadius: 8,
                  backgroundColor: '#d9ead3',
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  right: 16,
                  bottom: 10,
                  width: 80,
                  height: 34,
                  borderRadius: 8,
                  backgroundColor: '#cfe2f3',
                }}
              />
              {/* Map Roads */}
              <View
                style={{
                  position: 'absolute',
                  left: -10,
                  right: -10,
                  top: 34,
                  height: 8,
                  backgroundColor: '#ffffff',
                  transform: [{ rotate: '4deg' }],
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  left: -10,
                  right: -10,
                  bottom: 22,
                  height: 6,
                  backgroundColor: '#ffffff',
                  transform: [{ rotate: '-3deg' }],
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  top: -10,
                  bottom: -10,
                  left: '34%',
                  width: 8,
                  backgroundColor: '#ffffff',
                  transform: [{ rotate: '8deg' }],
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  top: -10,
                  bottom: -10,
                  right: '28%',
                  width: 6,
                  backgroundColor: '#ffffff',
                  transform: [{ rotate: '-6deg' }],
                }}
              />

              {/* Centered Map Pin */}
              <View className="flex-1 items-center justify-center">
                <View
                  style={{ backgroundColor: accent }}
                  className="h-9 w-9 rounded-full border-2 border-white items-center justify-center shadow-md"
                >
                  <Ionicons name="location" size={18} color="#ffffff" />
                </View>
              </View>
            </View>

            <View className="flex-row items-center justify-between px-3 py-2.5 bg-white">
              <View className="flex-row items-center flex-1 mr-2">
                <View className="flex-1">
                  <Text
                    style={{ color: tpl.previewText }}
                    className="text-xs font-bold"
                  >
                    Location Map
                  </Text>
                  <Text
                    className="text-[10px] text-slate-500"
                    numberOfLines={1}
                  >
                    {card.address || card.google_maps_url}
                  </Text>
                </View>
              </View>
              <View
                style={{ backgroundColor: `${accent}15` }}
                className="rounded-full px-2.5 py-1 flex-row items-center"
              >
                <Ionicons name="navigate" size={10} color={accent} />
                <Text style={{ color: accent }} className="ml-1 text-[10px] font-bold">
                  Directions
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {/* Communities & Associations */}
        {(() => {
          if (sections.communities === false) return null;
          const communities = sanitizePublicCommunities(card.communities);
          if (communities.length === 0) return null;
          const cTitle = card.communities_title?.trim() || 'Communities & Associations';
          const isScroll = card.communities_layout === 'scroll';
          return (
            <View className="mt-4">
              <View className="mb-2 flex-row items-center justify-between">
                <Text
                  style={{ color: tpl.previewText }}
                  className="text-xs font-bold"
                >
                  {cTitle}
                </Text>
                <Text className="text-[10px] font-semibold text-slate-400">
                  {communities.length}
                </Text>
              </View>
              {isScroll ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {communities.map((c) => (
                    <View
                      key={c.id}
                      style={{ width: 120 }}
                      className="items-center rounded-2xl border border-slate-200 bg-white p-2.5"
                    >
                      <View className="h-10 w-10 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 p-1">
                        {c.logo_url ? (
                          <Image
                            source={{ uri: c.logo_url }}
                            className="h-full w-full"
                            resizeMode="contain"
                          />
                        ) : (
                          <Text style={{ color: accent }} className="text-[10px] font-extrabold">
                            {(c.short_code || c.name.slice(0, 3)).toUpperCase()}
                          </Text>
                        )}
                      </View>
                      <Text
                        className="mt-1.5 text-center text-[10px] font-bold text-slate-900"
                        numberOfLines={2}
                      >
                        {c.short_code || c.name}
                      </Text>
                      {c.chapter_name ? (
                        <Text className="text-center text-[9px] text-slate-500" numberOfLines={1}>
                          {c.chapter_name}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </ScrollView>
              ) : (
                <View className="flex-row flex-wrap justify-between gap-y-2">
                  {communities.slice(0, 4).map((c) => (
                    <View
                      key={c.id}
                      className="w-[48%] items-center rounded-2xl border border-slate-200 bg-white p-2.5"
                    >
                      <View className="h-10 w-10 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 p-1">
                        {c.logo_url ? (
                          <Image
                            source={{ uri: c.logo_url }}
                            className="h-full w-full"
                            resizeMode="contain"
                          />
                        ) : (
                          <Text style={{ color: accent }} className="text-[10px] font-extrabold">
                            {(c.short_code || c.name.slice(0, 3)).toUpperCase()}
                          </Text>
                        )}
                      </View>
                      <Text
                        className="mt-1.5 text-center text-[10px] font-bold text-slate-900"
                        numberOfLines={2}
                      >
                        {c.short_code || c.name}
                      </Text>
                      {c.chapter_name ? (
                        <Text className="text-center text-[9px] text-slate-500" numberOfLines={1}>
                          {c.chapter_name}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })()}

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
