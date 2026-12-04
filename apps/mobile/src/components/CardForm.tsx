import {
  TEMPLATES,
  buildPublicCardUrl,
  slugifyName,
  type ButtonStyleOption,
  type CardFormValues,
  type CardProduct,
  type FontFamilyOption,
  type TemplateId,
} from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ENV } from '../lib/env';
import { uploadCardImage } from '../services/cards.service';
import { CardPreview } from './CardPreview';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { SectionCard } from './ui/SectionCard';

const ACCENT_PRESETS = [
  '#2563EB', // Brand Blue
  '#7C3AED', // Brand Purple
  '#4F46E5', // Indigo
  '#0F172A', // Executive Slate
  '#D4AF37', // Luxury Gold
  '#EA580C', // Studio Orange
  '#059669', // Emerald
  '#0891B2', // Cyan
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

interface CardFormProps {
  userId: string;
  initialValues: CardFormValues;
  mode: 'create' | 'edit';
  submitting: boolean;
  onSubmit: (values: CardFormValues, publishImmediately: boolean) => Promise<void>;
}

export function CardForm({
  userId,
  initialValues,
  mode,
  submitting,
  onSubmit,
}: CardFormProps) {
  const [values, setValues] = useState<CardFormValues>(initialValues);
  const [serviceDraft, setServiceDraft] = useState('');
  const [uploadingKind, setUploadingKind] = useState<'avatar' | 'logo' | 'cover' | null>(
    null
  );
  const [uploadingGalleryRow, setUploadingGalleryRow] = useState<0 | 1 | 2 | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productName, setProductName] = useState('');
  const [productPhotoUrl, setProductPhotoUrl] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [productDesc, setProductDesc] = useState('');
  const [productLink, setProductLink] = useState('');
  const [uploadingProductPhoto, setUploadingProductPhoto] = useState(false);
  const [uploadingPaymentQr, setUploadingPaymentQr] = useState(false);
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
  const [showPreview, setShowPreview] = useState(true);

  const updateField = <K extends keyof CardFormValues>(key: K, val: CardFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: val }));
  };

  const updateSocial = (
    key: keyof CardFormValues['social_links'],
    val: string
  ) => {
    setValues((prev) => ({
      ...prev,
      social_links: {
        ...prev.social_links,
        [key]: val,
      },
    }));
  };

  const handlePickImage = async (kind: 'avatar' | 'logo' | 'cover') => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission Needed',
        'Please allow photo library access to upload photos and logos.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: kind === 'cover' ? [16, 9] : [1, 1],
      quality: 0.65,
      exif: false,
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      base64: false,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const fieldKey =
      kind === 'avatar' ? 'avatar_url' : kind === 'logo' ? 'logo_url' : 'cover_url';
    // Show local image immediately in Live Preview while uploading without polluting saved URL
    setLocalPreviews((prev) => ({ ...prev, [kind]: asset.uri }));
    setImageErrors((prev) => ({ ...prev, [kind]: false }));
    setUploadingKind(kind);
    try {
      const publicUrl = await uploadCardImage({
        userId,
        localUri: asset.uri,
        kind,
        mimeType: asset.mimeType || 'image/jpeg',
        base64: asset.base64,
      });
      updateField(fieldKey, publicUrl);
      setLocalPreviews((prev) => ({ ...prev, [kind]: undefined }));
    } catch (err) {
      setLocalPreviews((prev) => ({ ...prev, [kind]: undefined }));
      Alert.alert(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to upload image'
      );
    } finally {
      setUploadingKind(null);
    }
  };

  const handleClearImage = (kind: 'avatar' | 'logo' | 'cover') => {
    const fieldKey =
      kind === 'avatar' ? 'avatar_url' : kind === 'logo' ? 'logo_url' : 'cover_url';
    updateField(fieldKey, '');
    setLocalPreviews((prev) => ({ ...prev, [kind]: undefined }));
    setImageErrors((prev) => ({ ...prev, [kind]: false }));
  };

  const getGalleryRows = (v: CardFormValues): [string[], string[], string[]] => {
    const raw = v.social_links?.gallery_rows;
    if (Array.isArray(raw)) {
      return [
        Array.isArray(raw[0]) ? raw[0].filter(Boolean) : [],
        Array.isArray(raw[1]) ? raw[1].filter(Boolean) : [],
        Array.isArray(raw[2]) ? raw[2].filter(Boolean) : [],
      ];
    }
    return [v.gallery_urls || [], [], []];
  };

  const applyGalleryRows = (nextRows: [string[], string[], string[]]) => {
    const flattened: string[] = [];
    for (const row of nextRows) {
      for (const u of row) {
        if (u && !flattened.includes(u)) flattened.push(u);
      }
    }
    setValues((prev) => ({
      ...prev,
      gallery_urls: flattened.slice(0, 36),
      social_links: {
        ...(prev.social_links || {}),
        gallery_rows: nextRows,
      },
    }));
  };

  const handlePickGalleryImages = async (rowIndex: 0 | 1 | 2) => {
    const currentRows = getGalleryRows(values);
    const currentRow = currentRows[rowIndex];
    if (currentRow.length >= 12) {
      Alert.alert('Limit Reached', `You can add up to 12 photos in Gallery Row ${rowIndex + 1}.`);
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Allow photo library access to upload gallery images.');
      return;
    }

    const remaining = 12 - currentRow.length;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.65,
      exif: false,
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      base64: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) return;

    setUploadingGalleryRow(rowIndex);
    try {
      const selectedAssets = result.assets.slice(0, remaining);
      const uploadedUrls = await Promise.all(
        selectedAssets.map((asset) =>
          uploadCardImage({
            userId,
            localUri: asset.uri,
            kind: 'gallery',
            mimeType: asset.mimeType || 'image/jpeg',
            base64: asset.base64,
          })
        )
      );
      if (uploadedUrls.length > 0) {
        const nextRows: [string[], string[], string[]] = [
          [...currentRows[0]],
          [...currentRows[1]],
          [...currentRows[2]],
        ];
        nextRows[rowIndex] = [...currentRow, ...uploadedUrls];
        applyGalleryRows(nextRows);
      }
    } catch (err) {
      Alert.alert(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to upload gallery image'
      );
    } finally {
      setUploadingGalleryRow(null);
    }
  };

  const handleRemoveGalleryImage = (rowIndex: 0 | 1 | 2, index: number) => {
    const currentRows = getGalleryRows(values);
    const nextRows: [string[], string[], string[]] = [
      [...currentRows[0]],
      [...currentRows[1]],
      [...currentRows[2]],
    ];
    nextRows[rowIndex] = currentRows[rowIndex].filter((_, i) => i !== index);
    applyGalleryRows(nextRows);
  };

  const openAddProduct = () => {
    setEditingProductId(null);
    setProductName('');
    setProductPhotoUrl('');
    setProductPrice('');
    setProductDesc('');
    setProductLink('');
    setProductModalOpen(true);
  };

  const openEditProduct = (item: CardProduct) => {
    setEditingProductId(item.id);
    setProductName(item.name);
    setProductPhotoUrl(item.photo_url || '');
    setProductPrice(item.price || '');
    setProductDesc(item.description || '');
    setProductLink(item.link_url || '');
    setProductModalOpen(true);
  };

  const handlePickProductPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Allow photo library access to upload a product photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.65,
      exif: false,
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      base64: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setUploadingProductPhoto(true);
    try {
      const publicUrl = await uploadCardImage({
        userId,
        localUri: asset.uri,
        kind: 'product',
        mimeType: asset.mimeType || 'image/jpeg',
      });
      setProductPhotoUrl(publicUrl);
    } catch (err) {
      Alert.alert(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to upload product photo'
      );
    } finally {
      setUploadingProductPhoto(false);
    }
  };

  const handlePickPaymentQr = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Allow photo library access to upload your Payment QR.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.75,
      exif: false,
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      base64: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setUploadingPaymentQr(true);
    try {
      const publicUrl = await uploadCardImage({
        userId,
        localUri: asset.uri,
        kind: 'payment',
        mimeType: asset.mimeType || 'image/jpeg',
        base64: asset.base64,
      });
      updateSocial('payment_qr_url', publicUrl);
    } catch (err) {
      Alert.alert(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to upload Payment QR image'
      );
    } finally {
      setUploadingPaymentQr(false);
    }
  };

  const handleSaveProduct = () => {
    if (!productName.trim()) {
      Alert.alert('Required', 'Please enter the product name.');
      return;
    }
    const current = values.products || [];
    const nextItem: CardProduct = {
      id: editingProductId || `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: productName.trim(),
      photo_url: productPhotoUrl.trim() || null,
      price: productPrice.trim() || null,
      description: productDesc.trim() || null,
      link_url: productLink.trim() || null,
    };

    if (editingProductId) {
      updateField(
        'products',
        current.map((p) => (p.id === editingProductId ? nextItem : p))
      );
    } else {
      if (current.length >= 20) {
        Alert.alert('Limit Reached', 'You can add up to 20 products.');
        return;
      }
      updateField('products', [...current, nextItem]);
    }
    setProductModalOpen(false);
  };

  const handleRemoveProduct = (id: string) => {
    const current = values.products || [];
    updateField(
      'products',
      current.filter((p) => p.id !== id)
    );
  };

  const handleAddService = () => {
    const trimmed = serviceDraft.trim();
    if (!trimmed) return;
    if (values.services.length >= 12) {
      Alert.alert('Limit Reached', 'You can add up to 12 services.');
      return;
    }
    if (!values.services.includes(trimmed)) {
      updateField('services', [...values.services, trimmed]);
    }
    setServiceDraft('');
  };

  const handleRemoveService = (index: number) => {
    updateField(
      'services',
      values.services.filter((_, i) => i !== index)
    );
  };

  const previewSlug = slugifyName(values.preferred_slug || values.full_name || 'your-name');
  const previewUrl = buildPublicCardUrl(ENV.publicWebUrl, previewSlug);
  const displayAvatarUri = localPreviews.avatar || values.avatar_url;
  const displayCoverUri = localPreviews.cover || values.cover_url;
  const displayLogoUri = localPreviews.logo || values.logo_url;
  const previewCardValues: CardFormValues = {
    ...values,
    avatar_url: displayAvatarUri,
    cover_url: displayCoverUri,
    logo_url: displayLogoUri,
  };

  return (
    <ScrollView className="flex-1 bg-white" contentContainerClassName="p-4 pb-14">
      {/* Live Preview Header Toggle */}
      <Pressable
        onPress={() => setShowPreview((p) => !p)}
        className="mb-4 flex-row items-center justify-between rounded-2xl border border-violet-200 bg-violet-50/70 px-4 py-3"
      >
        <View className="flex-row items-center">
          <View className="mr-2.5 h-8 w-8 items-center justify-center rounded-xl bg-violet-600">
            <Ionicons name="eye-outline" size={16} color="#ffffff" />
          </View>
          <View>
            <Text className="text-sm font-bold text-slate-900">Live Card Preview</Text>
            <Text className="text-[11px] text-slate-600">
              {showPreview ? 'Updates automatically as you type' : 'Tap to expand live card'}
            </Text>
          </View>
        </View>
        <Ionicons
          name={showPreview ? 'chevron-up' : 'chevron-down'}
          size={18}
          color="#7c3aed"
        />
      </Pressable>

      {showPreview ? (
        <View className="mb-5">
          <CardPreview card={previewCardValues} />
        </View>
      ) : null}

      {/* Section 1: Personal Information */}
      <SectionCard
        title="Personal Information"
        subtitle="Your name, designation, and profile photo"
        icon="person-outline"
        accent="blue"
        className="mb-4"
      >
        <View className="mb-3">
          <Pressable
            onPress={() => handlePickImage('avatar')}
            className="flex-row items-center rounded-2xl border border-dashed border-blue-300 bg-blue-50/40 p-3.5"
          >
            {uploadingKind === 'avatar' ? (
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-white">
                <ActivityIndicator size="small" color="#2563eb" />
              </View>
            ) : displayAvatarUri && !imageErrors.avatar ? (
              <Image
                key={displayAvatarUri}
                source={{ uri: displayAvatarUri }}
                className="h-14 w-14 rounded-2xl bg-slate-100"
                resizeMode="cover"
                onError={() => setImageErrors((prev) => ({ ...prev, avatar: true }))}
              />
            ) : (
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-blue-100">
                <Ionicons name="camera-outline" size={24} color="#2563eb" />
              </View>
            )}
            <View className="ml-3.5 flex-1">
              <Text className="text-sm font-bold text-slate-900">Profile Photo</Text>
              <Text className="text-xs text-slate-500">
                {uploadingKind === 'avatar'
                  ? 'Uploading photo...'
                  : displayAvatarUri
                  ? 'Tap to change photo'
                  : 'Upload square headshot'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </Pressable>
          {values.avatar_url && uploadingKind !== 'avatar' ? (
            <Pressable
              onPress={() => handleClearImage('avatar')}
              className="mt-1.5 self-end px-2 py-0.5"
            >
              <Text className="text-[11px] font-semibold text-red-500">Remove photo</Text>
            </Pressable>
          ) : null}
        </View>

        <View className="mb-4">
          <Pressable
            onPress={() => handlePickImage('cover')}
            className="flex-row items-center rounded-2xl border border-dashed border-violet-300 bg-violet-50/40 p-3.5"
          >
            {uploadingKind === 'cover' ? (
              <View className="h-14 w-20 items-center justify-center rounded-2xl bg-white">
                <ActivityIndicator size="small" color="#7c3aed" />
              </View>
            ) : displayCoverUri && !imageErrors.cover ? (
              <Image
                key={displayCoverUri}
                source={{ uri: displayCoverUri }}
                className="h-14 w-20 rounded-2xl bg-slate-100"
                resizeMode="cover"
                onError={() => setImageErrors((prev) => ({ ...prev, cover: true }))}
              />
            ) : (
              <View className="h-14 w-20 items-center justify-center rounded-2xl bg-violet-100">
                <Ionicons name="image-outline" size={24} color="#7c3aed" />
              </View>
            )}
            <View className="ml-3.5 flex-1">
              <Text className="text-sm font-bold text-slate-900">Cover Image</Text>
              <Text className="text-xs text-slate-500">
                {uploadingKind === 'cover'
                  ? 'Uploading cover...'
                  : displayCoverUri
                  ? 'Tap to change cover banner'
                  : 'Upload 16:9 website header'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </Pressable>
          {values.cover_url && uploadingKind !== 'cover' ? (
            <Pressable
              onPress={() => handleClearImage('cover')}
              className="mt-1.5 self-end px-2 py-0.5"
            >
              <Text className="text-[11px] font-semibold text-red-500">Remove cover</Text>
            </Pressable>
          ) : null}
        </View>

        <Input
          label="Full Name"
          required
          placeholder="e.g. Rahul Patil"
          value={values.full_name}
          onChangeText={(t) => updateField('full_name', t)}
        />
        <Input
          label="Designation"
          required
          placeholder="e.g. Founder & Product Architect"
          value={values.job_title}
          onChangeText={(t) => updateField('job_title', t)}
        />
      </SectionCard>

      {/* Section 2: Business Information */}
      <SectionCard
        title="Business Information"
        subtitle="Company brand, logo, category, and services"
        icon="briefcase-outline"
        accent="purple"
        className="mb-4"
      >
        <View className="mb-4">
          <Pressable
            onPress={() => handlePickImage('logo')}
            className="flex-row items-center rounded-2xl border border-dashed border-violet-300 bg-violet-50/40 p-3.5"
          >
            {uploadingKind === 'logo' ? (
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-white">
                <ActivityIndicator size="small" color="#7c3aed" />
              </View>
            ) : displayLogoUri && !imageErrors.logo ? (
              <Image
                key={displayLogoUri}
                source={{ uri: displayLogoUri }}
                className="h-14 w-14 rounded-2xl bg-white"
                resizeMode="contain"
                onError={() => setImageErrors((prev) => ({ ...prev, logo: true }))}
              />
            ) : (
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-violet-100">
                <Ionicons name="business-outline" size={24} color="#7c3aed" />
              </View>
            )}
            <View className="ml-3.5 flex-1">
              <Text className="text-sm font-bold text-slate-900">Company Logo</Text>
              <Text className="text-xs text-slate-500">
                {uploadingKind === 'logo'
                  ? 'Uploading logo...'
                  : displayLogoUri
                  ? 'Tap to change logo'
                  : 'Upload PNG/JPG company logo'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </Pressable>
          {values.logo_url && uploadingKind !== 'logo' ? (
            <Pressable
              onPress={() => handleClearImage('logo')}
              className="mt-1.5 self-end px-2 py-0.5"
            >
              <Text className="text-[11px] font-semibold text-red-500">Remove logo</Text>
            </Pressable>
          ) : null}
        </View>

        <Input
          label="Company Name"
          placeholder="e.g. SmartCard Technologies"
          value={values.company}
          onChangeText={(t) => updateField('company', t)}
        />
        <Input
          label="Business Category"
          placeholder="e.g. Software & Consulting, Real Estate, Healthcare"
          value={values.business_category}
          onChangeText={(t) => updateField('business_category', t)}
        />
        <Input
          label="About Business"
          multiline
          placeholder="Describe what your business offers..."
          value={values.bio}
          onChangeText={(t) => updateField('bio', t)}
        />

        <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
          Services
        </Text>
        <View className="flex-row gap-2">
          <TextInput
            placeholder="e.g. Mobile App Development"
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
        {values.services.length > 0 ? (
          <View className="mt-3 flex-row flex-wrap gap-2">
            {values.services.map((item, idx) => (
              <Pressable
                key={`${item}-${idx}`}
                onPress={() => handleRemoveService(idx)}
                className="flex-row items-center rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5"
              >
                <Text className="text-xs font-semibold text-violet-800">{item}</Text>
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

        {/* Our Products (with Photo) */}
        <View className="mt-5">
          <View className="mb-1.5 flex-row items-center justify-between">
            <Text className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Our Products ({(values.products || []).length}/20)
            </Text>
          </View>
          <Pressable
            onPress={openAddProduct}
            className="flex-row items-center rounded-2xl border border-dashed border-blue-300 bg-blue-50/40 p-3.5"
          >
            <View className="h-12 w-12 items-center justify-center rounded-xl bg-blue-100">
              <Ionicons name="cube-outline" size={22} color="#2563eb" />
            </View>
            <View className="ml-3.5 flex-1">
              <Text className="text-sm font-bold text-slate-900">Add Product</Text>
              <Text className="text-xs text-slate-500">
                Add product photo, name, price &amp; details
              </Text>
            </View>
            <Ionicons name="add-circle-outline" size={22} color="#2563eb" />
          </Pressable>

          {(values.products || []).length > 0 ? (
            <View className="mt-3 gap-2.5">
              {(values.products || []).map((prod) => (
                <View
                  key={prod.id}
                  className="flex-row items-center rounded-2xl border border-slate-200 bg-white p-2.5"
                >
                  <View className="h-14 w-16 overflow-hidden rounded-xl border border-slate-100 bg-slate-100 items-center justify-center">
                    {prod.photo_url ? (
                      <Image
                        source={{ uri: prod.photo_url }}
                        className="h-full w-full"
                        resizeMode="cover"
                      />
                    ) : (
                      <Ionicons name="cube-outline" size={20} color="#94a3b8" />
                    )}
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-sm font-bold text-slate-900" numberOfLines={1}>
                      {prod.name}
                    </Text>
                    {prod.price ? (
                      <Text className="text-xs font-bold text-blue-600">{prod.price}</Text>
                    ) : null}
                    {prod.description ? (
                      <Text className="text-[11px] text-slate-500" numberOfLines={1}>
                        {prod.description}
                      </Text>
                    ) : null}
                  </View>
                  <View className="flex-row items-center gap-1.5 ml-2">
                    <Pressable
                      onPress={() => openEditProduct(prod)}
                      className="rounded-lg bg-blue-50 px-2.5 py-1.5"
                    >
                      <Text className="text-xs font-bold text-blue-700">Edit</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleRemoveProduct(prod.id)}
                      className="rounded-lg bg-red-50 p-1.5"
                    >
                      <Ionicons name="trash-outline" size={14} color="#dc2626" />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* Photo Gallery 3-Row Slider Upload */}
        <View className="mt-5">
          <View className="mb-2">
            <Text className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Photo Gallery (3 Separate Rows)
            </Text>
            <Text className="text-[11px] text-slate-500">
              Upload different photos for each scrolling gallery row
            </Text>
          </View>

          {(
            [
              { index: 0 as const, label: 'Gallery Row 1', hint: 'Scrolls Left ←' },
              { index: 1 as const, label: 'Gallery Row 2', hint: 'Scrolls Right →' },
              { index: 2 as const, label: 'Gallery Row 3', hint: 'Scrolls Left ←' },
            ] as const
          ).map((rowMeta) => {
            const rowUrls = getGalleryRows(values)[rowMeta.index];
            const isUploading = uploadingGalleryRow === rowMeta.index;
            return (
              <View
                key={rowMeta.index}
                className="mb-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3"
              >
                <View className="mb-2 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-xs font-bold text-slate-800">{rowMeta.label}</Text>
                    <View className="rounded-full bg-violet-100 px-2 py-0.5">
                      <Text className="text-[10px] font-semibold text-violet-700">
                        {rowMeta.hint}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-[11px] font-semibold text-slate-500">
                    {rowUrls.length}/12
                  </Text>
                </View>

                <Pressable
                  onPress={() => handlePickGalleryImages(rowMeta.index)}
                  disabled={uploadingGalleryRow !== null}
                  className="flex-row items-center rounded-xl border border-dashed border-violet-300 bg-violet-50/50 p-2.5"
                >
                  <View className="h-9 w-9 items-center justify-center rounded-lg bg-violet-100">
                    {isUploading ? (
                      <ActivityIndicator size="small" color="#7c3aed" />
                    ) : (
                      <Ionicons name="images-outline" size={18} color="#7c3aed" />
                    )}
                  </View>
                  <View className="ml-2.5 flex-1">
                    <Text className="text-xs font-bold text-slate-900">
                      {isUploading ? 'Uploading Photos...' : `Add ${rowMeta.label} Photos`}
                    </Text>
                    <Text className="text-[11px] text-slate-500">
                      Select one or multiple photos
                    </Text>
                  </View>
                  <Ionicons name="add-circle-outline" size={20} color="#7c3aed" />
                </Pressable>

                {rowUrls.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="mt-2.5"
                    contentContainerStyle={{ gap: 8 }}
                  >
                    {rowUrls.map((uri, idx) => (
                      <View key={`${uri}-${idx}`} className="relative">
                        <Image
                          source={{ uri }}
                          className="h-16 w-24 rounded-xl border border-slate-200 bg-slate-100"
                          resizeMode="cover"
                        />
                        <Pressable
                          onPress={() => handleRemoveGalleryImage(rowMeta.index, idx)}
                          className="absolute -right-1.5 -top-1.5 h-5 w-5 items-center justify-center rounded-full bg-red-500 shadow-sm"
                        >
                          <Ionicons name="close" size={12} color="#ffffff" />
                        </Pressable>
                      </View>
                    ))}
                  </ScrollView>
                ) : null}
              </View>
            );
          })}
        </View>
      </SectionCard>

      {/* Section 3: Contact Information */}
      <SectionCard
        title="Contact Information"
        subtitle="Direct call, WhatsApp, website, and Google Maps"
        icon="call-outline"
        accent="blue"
        className="mb-4"
      >
        <Input
          label="Mobile Number"
          keyboardType="phone-pad"
          placeholder="+91 98765 43210"
          value={values.phone}
          onChangeText={(t) => updateField('phone', t)}
        />
        <Input
          label="WhatsApp Number"
          keyboardType="phone-pad"
          placeholder="+91 98765 43210"
          value={values.whatsapp}
          onChangeText={(t) => updateField('whatsapp', t)}
        />
        <Input
          label="Email"
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="rahul@company.com"
          value={values.email}
          onChangeText={(t) => updateField('email', t)}
        />
        <Input
          label="Website"
          autoCapitalize="none"
          keyboardType="url"
          placeholder="https://company.com"
          value={values.website}
          onChangeText={(t) => updateField('website', t)}
        />
        <Input
          label="Address"
          placeholder="Baner Road, Pune, Maharashtra"
          value={values.address}
          onChangeText={(t) => updateField('address', t)}
        />
        <Input
          label="Google Maps Link"
          autoCapitalize="none"
          keyboardType="url"
          placeholder="https://maps.google.com/?q=..."
          value={values.google_maps_url}
          onChangeText={(t) => updateField('google_maps_url', t)}
        />
      </SectionCard>

      {/* Section 3.5: Highlights / Stats Bar (3 Items) */}
      <SectionCard
        title="Highlights / Stats Bar"
        subtitle="Customize the 3 key numbers shown on your card"
        icon="stats-chart-outline"
        accent="blue"
        className="mb-4"
      >
        {(
          [
            { index: 0, defVal: '1+ Year', defLabel: 'Experience' },
            { index: 1, defVal: '50+', defLabel: 'Students Trained' },
            { index: 2, defVal: '10+', defLabel: 'Projects Delivered' },
          ] as const
        ).map((slot) => {
          const currentList = values.social_links.highlights || [
            { value: '', label: '' },
            { value: '', label: '' },
            { value: '', label: '' },
          ];
          const item = currentList[slot.index] || { value: '', label: '' };
          const updateHighlight = (field: 'value' | 'label', text: string) => {
            const next = [0, 1, 2].map((i) => ({
              value: currentList[i]?.value || '',
              label: currentList[i]?.label || '',
            }));
            next[slot.index] = { ...next[slot.index], [field]: text };
            setValues((prev) => ({
              ...prev,
              social_links: {
                ...(prev.social_links || {}),
                highlights: next,
              },
            }));
          };

          return (
            <View
              key={slot.index}
              className="mb-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3"
            >
              <Text className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Highlight {slot.index + 1}
              </Text>
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <Input
                    label="Number / Value"
                    placeholder={slot.defVal}
                    value={item.value}
                    onChangeText={(t) => updateHighlight('value', t)}
                  />
                </View>
                <View className="flex-[1.5]">
                  <Input
                    label="Label"
                    placeholder={slot.defLabel}
                    value={item.label}
                    onChangeText={(t) => updateHighlight('label', t)}
                  />
                </View>
              </View>
            </View>
          );
        })}
      </SectionCard>

      {/* Section 4: Social Media */}
      <SectionCard
        title="Social Media"
        subtitle="Connect your social channels"
        icon="share-social-outline"
        accent="purple"
        className="mb-4"
      >
        <Input
          label="Instagram"
          autoCapitalize="none"
          placeholder="https://instagram.com/yourhandle"
          value={values.social_links.instagram || ''}
          onChangeText={(t) => updateSocial('instagram', t)}
        />
        <Input
          label="Facebook"
          autoCapitalize="none"
          placeholder="https://facebook.com/yourpage"
          value={values.social_links.facebook || ''}
          onChangeText={(t) => updateSocial('facebook', t)}
        />
        <Input
          label="LinkedIn"
          autoCapitalize="none"
          placeholder="https://linkedin.com/in/yourprofile"
          value={values.social_links.linkedin || ''}
          onChangeText={(t) => updateSocial('linkedin', t)}
        />
        <Input
          label="YouTube"
          autoCapitalize="none"
          placeholder="https://youtube.com/@yourchannel"
          value={values.social_links.youtube || ''}
          onChangeText={(t) => updateSocial('youtube', t)}
        />
      </SectionCard>

      {/* Section 4.5: Payment QR & UPI */}
      <SectionCard
        title="Payment QR & UPI"
        subtitle="Upload GPay / PhonePe / Paytm QR or add your UPI ID"
        icon="qr-code-outline"
        accent="blue"
        className="mb-4"
      >
        <Pressable
          onPress={handlePickPaymentQr}
          disabled={uploadingPaymentQr}
          className="mb-3 flex-row items-center rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/40 p-3.5"
        >
          {uploadingPaymentQr ? (
            <View className="h-16 w-16 items-center justify-center rounded-xl bg-white">
              <ActivityIndicator size="small" color="#059669" />
            </View>
          ) : values.social_links.payment_qr_url ? (
            <Image
              source={{ uri: values.social_links.payment_qr_url }}
              className="h-16 w-16 rounded-xl border border-emerald-200 bg-white"
              resizeMode="contain"
            />
          ) : (
            <View className="h-16 w-16 items-center justify-center rounded-xl bg-emerald-100">
              <Ionicons name="qr-code-outline" size={26} color="#059669" />
            </View>
          )}
          <View className="ml-3.5 flex-1">
            <Text className="text-sm font-bold text-slate-900">
              {uploadingPaymentQr
                ? 'Uploading Payment QR...'
                : values.social_links.payment_qr_url
                ? 'Change Payment QR Image'
                : 'Upload Payment QR Photo'}
            </Text>
            <Text className="text-xs text-slate-500">
              Customers can scan this QR directly on your card
            </Text>
          </View>
          {values.social_links.payment_qr_url && !uploadingPaymentQr ? (
            <Pressable
              onPress={() => updateSocial('payment_qr_url', '')}
              className="ml-2 rounded-full bg-red-50 p-2"
            >
              <Ionicons name="trash-outline" size={16} color="#ef4444" />
            </Pressable>
          ) : (
            <Ionicons name="add-circle-outline" size={22} color="#059669" />
          )}
        </Pressable>

        <Input
          label="UPI ID (Optional)"
          autoCapitalize="none"
          placeholder="e.g. business@okicici"
          value={values.social_links.upi_id || ''}
          onChangeText={(t) => updateSocial('upi_id', t)}
        />
      </SectionCard>

      {/* Section 5: Website Template, Theme & Public URL */}
      <SectionCard
        title="Website Design & Public URL"
        subtitle="Choose a template, accent color, and link slug"
        icon="color-palette-outline"
        accent="blue"
        className="mb-6"
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
          <View className="flex-row gap-2.5">
            {TEMPLATES.map((tpl) => {
              const selected = values.template_id === tpl.id;
              return (
                <Pressable
                  key={tpl.id}
                  onPress={() =>
                    setValues((prev) => ({
                      ...prev,
                      template_id: tpl.id as TemplateId,
                      accent_color: tpl.previewAccent,
                      font_family: tpl.defaultFont,
                      button_style: tpl.defaultButtonStyle,
                    }))
                  }
                  className={`w-36 rounded-2xl border-2 p-2.5 ${
                    selected ? 'border-blue-600 bg-blue-50/40' : 'border-slate-200 bg-white'
                  }`}
                >
                  <View
                    style={{ backgroundColor: tpl.previewBg }}
                    className="mb-2 h-14 justify-between rounded-xl border border-slate-200 p-2"
                  >
                    <View
                      style={{ backgroundColor: tpl.previewAccent }}
                      className="h-2.5 w-10 rounded-full"
                    />
                    <View
                      style={{ backgroundColor: tpl.previewText, opacity: 0.4 }}
                      className="h-2 w-20 rounded-full"
                    />
                  </View>
                  <Text className="text-xs font-bold text-slate-900" numberOfLines={1}>
                    {tpl.name}
                  </Text>
                  <Text
                    className={`text-[10px] font-semibold ${
                      tpl.tier === 'premium' ? 'text-violet-600' : 'text-blue-600'
                    }`}
                  >
                    {tpl.category} • {tpl.tier.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
          Accent Color
        </Text>
        <View className="mb-4 flex-row flex-wrap gap-2.5">
          {ACCENT_PRESETS.map((hex) => {
            const active = values.accent_color.toUpperCase() === hex.toUpperCase();
            return (
              <Pressable
                key={hex}
                onPress={() => updateField('accent_color', hex)}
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

        <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
          Font
        </Text>
        <View className="mb-4 flex-row flex-wrap gap-2">
          {FONT_OPTIONS.map((f) => {
            const active = values.font_family === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => updateField('font_family', f.id)}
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
        <View className="mb-4 flex-row flex-wrap gap-2">
          {BUTTON_OPTIONS.map((b) => {
            const active = values.button_style === b.id;
            return (
              <Pressable
                key={b.id}
                onPress={() => updateField('button_style', b.id)}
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

        <Input
          label="Custom URL Slug (Optional)"
          autoCapitalize="none"
          placeholder="rahul-patil"
          value={values.preferred_slug || ''}
          onChangeText={(t) => updateField('preferred_slug', t.toLowerCase())}
          helperText={`Hosted URL: ${previewUrl}`}
        />
      </SectionCard>

      {/* Submit Actions */}
      {mode === 'create' ? (
        <View className="gap-3">
          <Button
            title="Publish Card & Generate Website"
            variant="primary"
            loading={submitting}
            disabled={Boolean(uploadingKind)}
            icon={<Ionicons name="rocket-outline" size={18} color="#ffffff" />}
            onPress={() => onSubmit(values, true)}
          />
          <Button
            title="Save as Draft"
            variant="outline"
            loading={submitting}
            disabled={Boolean(uploadingKind)}
            onPress={() => onSubmit(values, false)}
          />
        </View>
      ) : (
        <Button
          title="Save Changes & Update Live Website"
          variant="primary"
          loading={submitting}
          disabled={
            Boolean(uploadingKind) ||
            uploadingGalleryRow !== null ||
            uploadingProductPhoto ||
            uploadingPaymentQr
          }
          icon={<Ionicons name="checkmark-circle-outline" size={18} color="#ffffff" />}
          onPress={() => onSubmit(values, false)}
        />
      )}

      {/* Add / Edit Product Modal */}
      <Modal visible={productModalOpen} animationType="slide" presentationStyle="pageSheet">
        <ScrollView className="flex-1 bg-white" contentContainerClassName="p-5 pb-14">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-extrabold text-slate-900">
              {editingProductId ? 'Edit Product' : 'Add Product'}
            </Text>
            <Pressable
              onPress={() => setProductModalOpen(false)}
              className="rounded-full bg-slate-100 p-2"
            >
              <Ionicons name="close" size={20} color="#334155" />
            </Pressable>
          </View>

          <Pressable
            onPress={handlePickProductPhoto}
            className="mb-4 flex-row items-center rounded-2xl border border-dashed border-blue-300 bg-blue-50/40 p-3.5"
          >
            {uploadingProductPhoto ? (
              <View className="h-16 w-20 items-center justify-center rounded-xl bg-white">
                <ActivityIndicator size="small" color="#2563eb" />
              </View>
            ) : productPhotoUrl ? (
              <Image
                source={{ uri: productPhotoUrl }}
                className="h-16 w-20 rounded-xl bg-slate-100"
                resizeMode="cover"
              />
            ) : (
              <View className="h-16 w-20 items-center justify-center rounded-xl bg-blue-100">
                <Ionicons name="camera-outline" size={24} color="#2563eb" />
              </View>
            )}
            <View className="ml-3.5 flex-1">
              <Text className="text-sm font-bold text-slate-900">Product Photo</Text>
              <Text className="text-xs text-slate-500">
                {uploadingProductPhoto
                  ? 'Uploading photo...'
                  : productPhotoUrl
                  ? 'Tap to change photo'
                  : 'Tap to upload product image'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </Pressable>

          <Input
            label="Product Name"
            required
            placeholder="e.g. Smart POS Terminal"
            value={productName}
            onChangeText={setProductName}
          />
          <Input
            label="Price (Optional)"
            placeholder="e.g. ₹4,999"
            value={productPrice}
            onChangeText={setProductPrice}
          />
          <Input
            label="Short Description (Optional)"
            multiline
            placeholder="Key features or specifications..."
            value={productDesc}
            onChangeText={setProductDesc}
          />
          <Input
            label="Product Link / URL (Optional)"
            placeholder="e.g. https://yourstore.com/product"
            autoCapitalize="none"
            value={productLink}
            onChangeText={setProductLink}
          />

          <View className="mt-2">
            <Button
              title={editingProductId ? 'Save Product' : 'Add Product'}
              disabled={uploadingProductPhoto}
              onPress={handleSaveProduct}
            />
          </View>
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}
