import {
  DEFAULT_VISIBLE_SECTIONS,
  TEMPLATES,
  buildPublicCardUrl,
  normalizeTemplateId,
  slugifyName,
  type BusinessCard,
  type ButtonStyleOption,
  type FontFamilyOption,
  type SocialLinks,
  type TemplateId,
  type VisibleSections,
} from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CardPreview } from '../../../src/components/CardPreview';
import { Button } from '../../../src/components/ui/Button';
import { Input } from '../../../src/components/ui/Input';
import { SectionCard } from '../../../src/components/ui/SectionCard';
import { useAuth } from '../../../src/hooks/useAuth';
import { ENV } from '../../../src/lib/env';
import {
  cardToFormValues,
  getCardById,
  updateCardWebsiteCustomization,
  uploadCardImage,
} from '../../../src/services/cards.service';

const ACCENT_PRESETS = [
  '#2563EB',
  '#7C3AED',
  '#4F46E5',
  '#0F172A',
  '#D4AF37',
  '#0D9488',
  '#EA580C',
  '#DC2626',
];

const FONT_OPTIONS: Array<{ id: FontFamilyOption; label: string }> = [
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'mono', label: 'Mono' },
  { id: 'display', label: 'Display' },
];

const BUTTON_OPTIONS: Array<{ id: ButtonStyleOption; label: string }> = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'pill', label: 'Pill' },
  { id: 'sharp', label: 'Sharp' },
  { id: 'outline', label: 'Outline' },
];

const SECTION_LABELS: Array<{ key: keyof VisibleSections; label: string }> = [
  { key: 'about', label: 'About Business' },
  { key: 'contact', label: 'Contact Details' },
  { key: 'services', label: 'Services & Offerings' },
  { key: 'social', label: 'Social Media Links' },
  { key: 'map', label: 'Address & Google Maps' },
  { key: 'inquiry', label: 'Visitor Inquiry Form' },
];

export default function CustomizeWebsiteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();

  const [card, setCard] = useState<BusinessCard | null>(null);
  const [templateId, setTemplateId] = useState<TemplateId>('classic-professional');
  const [accentColor, setAccentColor] = useState('#2563EB');
  const [fontFamily, setFontFamily] = useState<FontFamilyOption>('sans');
  const [buttonStyle, setButtonStyle] = useState<ButtonStyleOption>('rounded');
  const [visibleSections, setVisibleSections] = useState<VisibleSections>({
    ...DEFAULT_VISIBLE_SECTIONS,
  });
  const [services, setServices] = useState<string[]>([]);
  const [serviceDraft, setServiceDraft] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLinks>({});
  const [preferredSlug, setPreferredSlug] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'avatar' | 'cover' | 'logo' | null>(null);
  const [localPreviews, setLocalPreviews] = useState<{
    avatar?: string;
    cover?: string;
    logo?: string;
  }>({});
  const [imageErrors, setImageErrors] = useState<{
    avatar?: boolean;
    cover?: boolean;
    logo?: boolean;
  }>({});

  useEffect(() => {
    if (!id) return;
    getCardById(id)
      .then((data) => {
        setCard(data);
        setTemplateId(normalizeTemplateId(data.template_id));
        setAccentColor(data.accent_color || '#2563EB');
        setFontFamily(data.font_family || 'sans');
        setButtonStyle(data.button_style || 'rounded');
        setVisibleSections({
          ...DEFAULT_VISIBLE_SECTIONS,
          ...(data.visible_sections || {}),
        });
        setServices(data.services || []);
        setSocialLinks(data.social_links || {});
        setPreferredSlug(data.slug || '');
        setAvatarUrl(data.avatar_url || '');
        setCoverUrl(data.cover_url || '');
        setLogoUrl(data.logo_url || '');
      })
      .catch((err) => {
        Alert.alert('Load Error', err instanceof Error ? err.message : 'Unable to load card');
        router.back();
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleUpload = async (kind: 'avatar' | 'cover' | 'logo') => {
    if (!user?.id) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Allow photo library access to upload images.');
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: kind === 'cover' ? [16, 9] : [1, 1],
      quality: 0.65,
      base64: false,
    });
    if (res.canceled || !res.assets[0]) return;

    const asset = res.assets[0];
    // Show local image immediately in Live Preview without overwriting persisted URL
    setLocalPreviews((prev) => ({ ...prev, [kind]: asset.uri }));
    setImageErrors((prev) => ({ ...prev, [kind]: false }));

    setUploading(kind);
    try {
      const url = await uploadCardImage({
        userId: user.id,
        localUri: asset.uri,
        kind,
        mimeType: asset.mimeType || 'image/jpeg',
        base64: asset.base64,
      });
      if (kind === 'avatar') setAvatarUrl(url);
      else if (kind === 'cover') setCoverUrl(url);
      else setLogoUrl(url);
      setLocalPreviews((prev) => ({ ...prev, [kind]: undefined }));
    } catch (err) {
      setLocalPreviews((prev) => ({ ...prev, [kind]: undefined }));
      Alert.alert('Upload Failed', err instanceof Error ? err.message : 'Try again');
    } finally {
      setUploading(null);
    }
  };

  const handleSelectTemplate = (tplId: TemplateId) => {
    setTemplateId(tplId);
    const tpl = TEMPLATES.find((t) => t.id === tplId);
    if (tpl) {
      setAccentColor(tpl.previewAccent);
      setFontFamily(tpl.defaultFont);
      setButtonStyle(tpl.defaultButtonStyle);
    }
  };

  const handleAddService = () => {
    const trimmed = serviceDraft.trim();
    if (!trimmed) return;
    if (services.length >= 12) {
      Alert.alert('Limit Reached', 'You can add up to 12 services.');
      return;
    }
    if (!services.includes(trimmed)) {
      setServices((prev) => [...prev, trimmed]);
    }
    setServiceDraft('');
  };

  const handleSave = async () => {
    if (!card) return;
    if (uploading) {
      Alert.alert('Upload In Progress', 'Please wait a moment for the image upload to finish.');
      return;
    }
    setSaving(true);
    try {
      await updateCardWebsiteCustomization({
        cardId: card.id,
        template_id: templateId,
        accent_color: accentColor,
        font_family: fontFamily,
        button_style: buttonStyle,
        visible_sections: visibleSections,
        services,
        social_links: socialLinks,
        preferred_slug: preferredSlug,
        existingSlug: card.slug,
        avatar_url: avatarUrl,
        cover_url: coverUrl,
        logo_url: logoUrl,
      });
      Alert.alert(
        'Website Updated!',
        'Your template and customizations are now live on your public URL.',
        [{ text: 'Done', onPress: () => router.back() }]
      );
    } catch (err) {
      Alert.alert('Save Failed', err instanceof Error ? err.message : 'Try again');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !card) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const displayAvatarUrl = localPreviews.avatar || avatarUrl;
  const displayCoverUrl = localPreviews.cover || coverUrl;
  const displayLogoUrl = localPreviews.logo || logoUrl;

  const previewCard = {
    ...cardToFormValues(card),
    template_id: templateId,
    accent_color: accentColor,
    font_family: fontFamily,
    button_style: buttonStyle,
    visible_sections: visibleSections,
    services,
    social_links: socialLinks,
    avatar_url: displayAvatarUrl,
    cover_url: displayCoverUrl,
    logo_url: displayLogoUrl,
  };

  const liveUrl = buildPublicCardUrl(
    ENV.publicWebUrl,
    slugifyName(preferredSlug || card.slug || card.full_name)
  );

  return (
    <ScrollView className="flex-1 bg-white" contentContainerClassName="p-4 pb-14">
      <Text className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
        Live Website Preview
      </Text>
      <View className="mb-5">
        <CardPreview card={previewCard} />
      </View>

      {/* 1. Template Selection */}
      <SectionCard
        title="Website Template"
        subtitle="Switch template anytime without changing your URL"
        icon="color-palette-outline"
        accent="purple"
        className="mb-4"
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2.5">
            {TEMPLATES.map((tpl) => {
              const selected = templateId === tpl.id;
              return (
                <Pressable
                  key={tpl.id}
                  onPress={() => handleSelectTemplate(tpl.id)}
                  className={`w-40 rounded-2xl border-2 p-2.5 ${
                    selected ? 'border-blue-600 bg-blue-50/40' : 'border-slate-200 bg-white'
                  }`}
                >
                  <View
                    style={{ backgroundColor: tpl.previewBg }}
                    className="mb-2 h-14 justify-between rounded-xl border border-slate-200 p-2"
                  >
                    <View className="flex-row items-center justify-between">
                      <View
                        style={{ backgroundColor: tpl.previewAccent }}
                        className="h-2.5 w-10 rounded-full"
                      />
                      <View
                        className={`rounded-full px-1.5 py-0.5 ${
                          tpl.tier === 'premium' ? 'bg-violet-600' : 'bg-blue-600'
                        }`}
                      >
                        <Text className="text-[8px] font-bold uppercase text-white">
                          {tpl.tier}
                        </Text>
                      </View>
                    </View>
                    <View
                      style={{ backgroundColor: tpl.previewText, opacity: 0.45 }}
                      className="h-2 w-20 rounded-full"
                    />
                  </View>
                  <Text className="text-xs font-bold text-slate-900" numberOfLines={1}>
                    {tpl.name}
                  </Text>
                  <Text className="text-[10px] text-slate-500">{tpl.category}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </SectionCard>

      {/* 2. Theme Color, Font, Button Style */}
      <SectionCard
        title="Theme Color, Font & Buttons"
        icon="brush-outline"
        accent="blue"
        className="mb-4"
      >
        <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
          Theme Color
        </Text>
        <View className="mb-3 flex-row flex-wrap gap-2.5">
          {ACCENT_PRESETS.map((hex) => {
            const active = accentColor.toUpperCase() === hex.toUpperCase();
            return (
              <Pressable
                key={hex}
                onPress={() => setAccentColor(hex)}
                style={{ backgroundColor: hex }}
                className={`h-9 w-9 items-center justify-center rounded-full ${
                  active ? 'border-2 border-slate-900' : ''
                }`}
              >
                {active ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
              </Pressable>
            );
          })}
        </View>
        <Input
          label="Custom Hex Color"
          autoCapitalize="characters"
          maxLength={7}
          value={accentColor}
          onChangeText={(t) => setAccentColor(t)}
          placeholder="#2563EB"
        />

        <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
          Font
        </Text>
        <View className="mb-4 flex-row flex-wrap gap-2">
          {FONT_OPTIONS.map((f) => {
            const active = fontFamily === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => setFontFamily(f.id)}
                className={`rounded-xl px-3.5 py-2 ${
                  active ? 'bg-blue-600' : 'border border-slate-200 bg-slate-50'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    active ? 'text-white' : 'text-slate-700'
                  }`}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
          Button Style
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {BUTTON_OPTIONS.map((b) => {
            const active = buttonStyle === b.id;
            return (
              <Pressable
                key={b.id}
                onPress={() => setButtonStyle(b.id)}
                className={`rounded-xl px-3.5 py-2 ${
                  active ? 'bg-violet-600' : 'border border-slate-200 bg-slate-50'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    active ? 'text-white' : 'text-slate-700'
                  }`}
                >
                  {b.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SectionCard>

      {/* 3. Profile Photo, Cover Image & Logo */}
      <SectionCard
        title="Profile Photo & Cover Image"
        icon="images-outline"
        accent="purple"
        className="mb-4"
      >
        <View className="flex-row gap-2.5">
          <View className="flex-1 items-center">
            <Pressable
              onPress={() => handleUpload('avatar')}
              className="w-full items-center rounded-2xl border border-dashed border-blue-300 bg-blue-50/40 p-3"
            >
              {uploading === 'avatar' ? (
                <ActivityIndicator size="small" color="#2563eb" />
              ) : displayAvatarUrl && !imageErrors.avatar ? (
                <Image
                  key={displayAvatarUrl}
                  source={{ uri: displayAvatarUrl }}
                  className="h-12 w-12 rounded-xl bg-slate-100"
                  resizeMode="cover"
                  onError={() => setImageErrors((prev) => ({ ...prev, avatar: true }))}
                />
              ) : (
                <Ionicons name="person-circle-outline" size={26} color="#2563eb" />
              )}
              <Text className="mt-1.5 text-[11px] font-semibold text-slate-700">
                Profile Photo
              </Text>
            </Pressable>
            {avatarUrl ? (
              <Pressable
                onPress={() => {
                  setAvatarUrl('');
                  setLocalPreviews((prev) => ({ ...prev, avatar: undefined }));
                  setImageErrors((prev) => ({ ...prev, avatar: false }));
                }}
                className="mt-1.5"
              >
                <Text className="text-[10px] font-semibold text-red-500">Remove</Text>
              </Pressable>
            ) : null}
          </View>

          <View className="flex-1 items-center">
            <Pressable
              onPress={() => handleUpload('cover')}
              className="w-full items-center rounded-2xl border border-dashed border-violet-300 bg-violet-50/40 p-3"
            >
              {uploading === 'cover' ? (
                <ActivityIndicator size="small" color="#7c3aed" />
              ) : displayCoverUrl && !imageErrors.cover ? (
                <Image
                  key={displayCoverUrl}
                  source={{ uri: displayCoverUrl }}
                  className="h-12 w-full rounded-xl bg-slate-100"
                  resizeMode="cover"
                  onError={() => setImageErrors((prev) => ({ ...prev, cover: true }))}
                />
              ) : (
                <Ionicons name="image-outline" size={26} color="#7c3aed" />
              )}
              <Text className="mt-1.5 text-[11px] font-semibold text-slate-700">
                Cover Image
              </Text>
            </Pressable>
            {coverUrl ? (
              <Pressable
                onPress={() => {
                  setCoverUrl('');
                  setLocalPreviews((prev) => ({ ...prev, cover: undefined }));
                  setImageErrors((prev) => ({ ...prev, cover: false }));
                }}
                className="mt-1.5"
              >
                <Text className="text-[10px] font-semibold text-red-500">Remove</Text>
              </Pressable>
            ) : null}
          </View>

          <View className="flex-1 items-center">
            <Pressable
              onPress={() => handleUpload('logo')}
              className="w-full items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3"
            >
              {uploading === 'logo' ? (
                <ActivityIndicator size="small" color="#0f172a" />
              ) : displayLogoUrl && !imageErrors.logo ? (
                <Image
                  key={displayLogoUrl}
                  source={{ uri: displayLogoUrl }}
                  className="h-12 w-12 rounded-xl bg-white"
                  resizeMode="contain"
                  onError={() => setImageErrors((prev) => ({ ...prev, logo: true }))}
                />
              ) : (
                <Ionicons name="business-outline" size={26} color="#475569" />
              )}
              <Text className="mt-1.5 text-[11px] font-semibold text-slate-700">
                Logo
              </Text>
            </Pressable>
            {logoUrl ? (
              <Pressable
                onPress={() => {
                  setLogoUrl('');
                  setLocalPreviews((prev) => ({ ...prev, logo: undefined }));
                  setImageErrors((prev) => ({ ...prev, logo: false }));
                }}
                className="mt-1.5"
              >
                <Text className="text-[10px] font-semibold text-red-500">Remove</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </SectionCard>

      {/* 4. Website Sections */}
      <SectionCard
        title="Website Sections"
        subtitle="Choose which sections appear on your hosted page"
        icon="layers-outline"
        accent="blue"
        className="mb-4"
      >
        <View className="gap-3">
          {SECTION_LABELS.map(({ key, label }) => (
            <View key={key} className="flex-row items-center justify-between">
              <Text className="text-sm font-medium text-slate-800">{label}</Text>
              <Switch
                value={visibleSections[key]}
                trackColor={{ false: '#cbd5e1', true: '#7c3aed' }}
                thumbColor="#ffffff"
                onValueChange={(val) =>
                  setVisibleSections((prev) => ({ ...prev, [key]: val }))
                }
              />
            </View>
          ))}
        </View>
      </SectionCard>

      {/* 5. Services */}
      <SectionCard
        title="Services"
        icon="briefcase-outline"
        accent="purple"
        className="mb-4"
      >
        <View className="flex-row gap-2">
          <TextInput
            placeholder="Add a service..."
            placeholderTextColor="#94a3b8"
            value={serviceDraft}
            onChangeText={setServiceDraft}
            onSubmitEditing={handleAddService}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900"
          />
          <Pressable
            onPress={handleAddService}
            className="items-center justify-center rounded-xl bg-violet-600 px-4"
          >
            <Text className="text-xs font-bold text-white">Add</Text>
          </Pressable>
        </View>
        {services.length > 0 ? (
          <View className="mt-3 flex-row flex-wrap gap-2">
            {services.map((s, idx) => (
              <Pressable
                key={`${s}-${idx}`}
                onPress={() =>
                  setServices((prev) => prev.filter((_, i) => i !== idx))
                }
                className="flex-row items-center rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5"
              >
                <Text className="text-xs font-semibold text-violet-800">{s}</Text>
                <Ionicons
                  name="close-circle"
                  size={14}
                  color="#7c3aed"
                  style={{ marginLeft: 6 }}
                />
              </Pressable>
            ))}
          </View>
        ) : null}
      </SectionCard>

      {/* 6. Social Media Links */}
      <SectionCard
        title="Social Media Links"
        icon="share-social-outline"
        accent="blue"
        className="mb-4"
      >
        <Input
          label="Instagram"
          autoCapitalize="none"
          value={socialLinks.instagram || ''}
          onChangeText={(t) => setSocialLinks((p) => ({ ...p, instagram: t }))}
          placeholder="https://instagram.com/..."
        />
        <Input
          label="Facebook"
          autoCapitalize="none"
          value={socialLinks.facebook || ''}
          onChangeText={(t) => setSocialLinks((p) => ({ ...p, facebook: t }))}
          placeholder="https://facebook.com/..."
        />
        <Input
          label="LinkedIn"
          autoCapitalize="none"
          value={socialLinks.linkedin || ''}
          onChangeText={(t) => setSocialLinks((p) => ({ ...p, linkedin: t }))}
          placeholder="https://linkedin.com/in/..."
        />
        <Input
          label="YouTube"
          autoCapitalize="none"
          value={socialLinks.youtube || ''}
          onChangeText={(t) => setSocialLinks((p) => ({ ...p, youtube: t }))}
          placeholder="https://youtube.com/@..."
        />
        <Input
          label="X / Twitter"
          autoCapitalize="none"
          value={socialLinks.twitter || ''}
          onChangeText={(t) => setSocialLinks((p) => ({ ...p, twitter: t }))}
          placeholder="https://x.com/..."
        />
        <Input
          label="GitHub"
          autoCapitalize="none"
          value={socialLinks.github || ''}
          onChangeText={(t) => setSocialLinks((p) => ({ ...p, github: t }))}
          placeholder="https://github.com/..."
        />
        <Input
          label="Booking / Calendly Link"
          autoCapitalize="none"
          value={socialLinks.calendly || ''}
          onChangeText={(t) => setSocialLinks((p) => ({ ...p, calendly: t }))}
          placeholder="https://calendly.com/..."
        />
      </SectionCard>

      {/* 7. Custom Slug */}
      <SectionCard
        title="Public Website URL"
        icon="link-outline"
        accent="purple"
        className="mb-6"
      >
        <Input
          label="Website Slug"
          autoCapitalize="none"
          value={preferredSlug}
          onChangeText={(t) => setPreferredSlug(t.toLowerCase())}
          placeholder="rahul-patil"
          helperText={`Live URL: ${liveUrl}`}
        />
      </SectionCard>

      <Button
        title="Save & Update Live Website"
        variant="primary"
        loading={saving}
        disabled={Boolean(uploading)}
        icon={<Ionicons name="checkmark-circle-outline" size={18} color="#ffffff" />}
        onPress={handleSave}
      />
    </ScrollView>
  );
}
