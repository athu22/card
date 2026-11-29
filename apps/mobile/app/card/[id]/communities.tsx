import {
  COMMUNITY_SUGGESTIONS,
  DEFAULT_VISIBLE_SECTIONS,
  sanitizePublicCommunities,
  type BusinessCard,
  type CommunityLayoutOption,
  type CommunityMembership,
} from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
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
import {
  getCardById,
  publishCard,
} from '../../../src/services/cards.service';
import {
  createCommunityMembership,
  deleteCommunityMembership,
  listCardCommunities,
  listUploadedMediaLogos,
  reorderCommunityMemberships,
  updateCommunityMembership,
  updateCommunitySectionSettings,
  uploadCommunityLogo,
} from '../../../src/services/communities.service';

export default function CardCommunitiesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();

  const [card, setCard] = useState<BusinessCard | null>(null);
  const [communities, setCommunities] = useState<CommunityMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const [sectionEnabled, setSectionEnabled] = useState(true);
  const [sectionTitle, setSectionTitle] = useState('Communities & Associations');
  const [sectionLayout, setSectionLayout] = useState<CommunityLayoutOption>('grid');
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Add / Edit Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CommunityMembership | null>(null);
  const [name, setName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [chapterName, setChapterName] = useState('');
  const [memberName, setMemberName] = useState('');
  const [membershipId, setMembershipId] = useState('');
  const [showMembershipId, setShowMembershipId] = useState(false);
  const [designation, setDesignation] = useState('');
  const [startYear, setStartYear] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [description, setDescription] = useState('');
  const [isVisible, setIsVisible] = useState(true);

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [submittingForm, setSubmittingForm] = useState(false);
  const [existingLogos, setExistingLogos] = useState<Array<{ name: string; url: string }>>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [cardData, commData] = await Promise.all([
        getCardById(id),
        listCardCommunities(id),
      ]);
      setCard(cardData);
      setCommunities(commData);
      setSectionEnabled(cardData.visible_sections?.communities !== false);
      setSectionTitle(cardData.communities_title || 'Communities & Associations');
      setSectionLayout(cardData.communities_layout === 'scroll' ? 'scroll' : 'grid');
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof Error ? err.message : 'Unable to load communities'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const openAddForm = () => {
    setEditingItem(null);
    setName('');
    setShortCode('');
    setLogoUrl('');
    setChapterName('');
    setMemberName(card?.full_name || '');
    setMembershipId('');
    setShowMembershipId(false);
    setDesignation('Member');
    setStartYear('');
    setWebsiteUrl('');
    setDescription('');
    setIsVisible(true);
    setFormOpen(true);
  };

  const openEditForm = (item: CommunityMembership) => {
    setEditingItem(item);
    setName(item.name);
    setShortCode(item.short_code || '');
    setLogoUrl(item.logo_url || '');
    setChapterName(item.chapter_name || '');
    setMemberName(item.member_name || '');
    setMembershipId(item.membership_id || '');
    setShowMembershipId(Boolean(item.show_membership_id));
    setDesignation(item.designation || '');
    setStartYear(item.start_year ? String(item.start_year) : '');
    setWebsiteUrl(item.website_url || '');
    setDescription(item.description || '');
    setIsVisible(item.is_visible);
    setFormOpen(true);
  };

  const handlePickLogo = async () => {
    if (!user) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Allow photo library access to upload a logo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.65,
      base64: false,
    });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setUploadingLogo(true);
    try {
      const uploadedUrl = await uploadCommunityLogo({
        userId: user.id,
        localUri: asset.uri,
        mimeType: asset.mimeType || 'image/png',
        base64: asset.base64,
      });
      setLogoUrl(uploadedUrl);
    } catch (err) {
      Alert.alert(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to upload community logo'
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleOpenExistingLogos = async () => {
    if (!user) return;
    try {
      const imgs = await listUploadedMediaLogos(user.id);
      setExistingLogos(imgs);
      setPickerOpen(true);
    } catch {
      Alert.alert('Error', 'Unable to load existing uploaded images');
    }
  };

  const handleSaveMembership = async () => {
    if (!id || !user) return;
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter the community or association name.');
      return;
    }

    const parsedYear = startYear.trim() ? Number(startYear.trim()) : null;
    if (startYear.trim() && (!Number.isInteger(parsedYear) || parsedYear! < 1900 || parsedYear! > 2100)) {
      Alert.alert('Invalid Year', 'Please enter a valid start year (e.g. 2022).');
      return;
    }

    setSubmittingForm(true);
    try {
      const payload = {
        name: name.trim(),
        short_code: shortCode.trim(),
        logo_url: logoUrl.trim(),
        chapter_name: chapterName.trim(),
        member_name: memberName.trim(),
        membership_id: membershipId.trim(),
        show_membership_id: showMembershipId,
        designation: designation.trim(),
        start_year: parsedYear,
        website_url: websiteUrl.trim(),
        description: description.trim(),
        is_visible: isVisible,
        sort_order: editingItem ? editingItem.sort_order : communities.length,
      };

      if (editingItem) {
        await updateCommunityMembership(editingItem.id, payload);
      } else {
        await createCommunityMembership({
          cardId: id,
          userId: user.id,
          input: payload,
        });
      }

      setFormOpen(false);
      await loadData();
    } catch (err) {
      Alert.alert(
        'Could Not Save',
        err instanceof Error ? err.message : 'Unable to save community membership'
      );
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleDelete = (item: CommunityMembership) => {
    Alert.alert(
      'Delete Membership',
      `Remove "${item.name}" from your digital card?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCommunityMembership(item.id);
              await loadData();
            } catch (err) {
              Alert.alert(
                'Delete Failed',
                err instanceof Error ? err.message : 'Unable to delete membership'
              );
            }
          },
        },
      ]
    );
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if (!id) return;
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= communities.length) return;

    const next = [...communities];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setCommunities(next);

    try {
      await reorderCommunityMemberships(
        id,
        next.map((c) => c.id)
      );
    } catch (err) {
      Alert.alert(
        'Reorder Failed',
        err instanceof Error ? err.message : 'Could not save order'
      );
      await loadData();
    }
  };

  const handleToggleVisible = async (item: CommunityMembership) => {
    try {
      await updateCommunityMembership(item.id, { is_visible: !item.is_visible });
      await loadData();
    } catch (err) {
      Alert.alert(
        'Update Failed',
        err instanceof Error ? err.message : 'Could not update visibility'
      );
    }
  };

  const handleSaveSettings = async (publishAction?: 'draft' | 'publish') => {
    if (!card || !id) return;
    setSavingSettings(true);
    try {
      const nextSections = {
        ...DEFAULT_VISIBLE_SECTIONS,
        ...(card.visible_sections || {}),
        communities: sectionEnabled,
      };
      await updateCommunitySectionSettings({
        cardId: id,
        communities_title: sectionTitle,
        communities_layout: sectionLayout,
        visible_sections: nextSections,
        status: publishAction === 'draft' ? 'draft' : undefined,
      });

      if (publishAction === 'publish') {
        await publishCard({
          ...card,
          communities_title: sectionTitle,
          communities_layout: sectionLayout,
          visible_sections: nextSections,
        });
        Alert.alert('Published', 'Communities section saved and published live!');
      } else if (publishAction === 'draft') {
        Alert.alert('Saved as Draft', 'Card saved as draft.');
      } else {
        Alert.alert('Saved', 'Section settings updated.');
      }
      await loadData();
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err instanceof Error ? err.message : 'Could not save settings'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading || !card) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const previewCard: BusinessCard = {
    ...card,
    communities_title: sectionTitle,
    communities_layout: sectionLayout,
    visible_sections: {
      ...DEFAULT_VISIBLE_SECTIONS,
      ...(card.visible_sections || {}),
      communities: sectionEnabled,
    },
    communities: sanitizePublicCommunities(communities),
  };

  return (
    <ScrollView className="flex-1 bg-white" contentContainerClassName="p-4 pb-16">
      {/* Section Settings */}
      <SectionCard
        title="Section Settings"
        subtitle="Customize visibility, heading, and layout"
        icon="options-outline"
        accent="blue"
        className="mb-4"
      >
        <View className="mb-3 flex-row items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
          <View className="flex-1 pr-3">
            <Text className="text-sm font-bold text-slate-900">Show on Public Card</Text>
            <Text className="text-xs text-slate-500">
              Automatically hidden if no memberships are added
            </Text>
          </View>
          <Switch value={sectionEnabled} onValueChange={setSectionEnabled} />
        </View>

        <Input
          label="Section Title"
          placeholder="Communities & Associations"
          value={sectionTitle}
          onChangeText={setSectionTitle}
        />

        <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
          Display Layout
        </Text>
        <View className="mb-4 flex-row gap-2">
          {(['grid', 'scroll'] as const).map((opt) => {
            const active = sectionLayout === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => setSectionLayout(opt)}
                className={`flex-1 flex-row items-center justify-center rounded-xl border py-2.5 ${
                  active
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <Ionicons
                  name={opt === 'grid' ? 'grid-outline' : 'albums-outline'}
                  size={15}
                  color={active ? '#2563eb' : '#64748b'}
                />
                <Text
                  className={`ml-1.5 text-xs font-bold ${
                    active ? 'text-blue-700' : 'text-slate-600'
                  }`}
                >
                  {opt === 'grid' ? '2-Column Grid' : 'Horizontal Scroll'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button
              title="Preview Card"
              variant="outline"
              onPress={() => setShowPreviewModal(true)}
            />
          </View>
          <View className="flex-1">
            <Button
              title="Save Settings"
              loading={savingSettings}
              onPress={() => handleSaveSettings()}
            />
          </View>
        </View>
      </SectionCard>

      {/* Memberships List */}
      <SectionCard
        title={`Memberships (${communities.length})`}
        subtitle="Add BNI, CREDAI, Rotary, Lions, Chamber, or any group"
        icon="ribbon-outline"
        accent="purple"
        className="mb-4"
      >
        <Pressable
          onPress={openAddForm}
          className="mb-4 flex-row items-center justify-center rounded-2xl border border-dashed border-violet-300 bg-violet-50/50 py-3.5"
        >
          <Ionicons name="add-circle" size={20} color="#7c3aed" />
          <Text className="ml-2 text-sm font-bold text-violet-700">
            Add Community / Association
          </Text>
        </Pressable>

        {communities.length === 0 ? (
          <View className="items-center rounded-2xl bg-slate-50 p-6">
            <Ionicons name="people-outline" size={32} color="#94a3b8" />
            <Text className="mt-2 text-sm font-bold text-slate-700">
              No memberships added yet
            </Text>
            <Text className="mt-1 text-center text-xs text-slate-500">
              Tap “Add Community / Association” above to showcase your memberships.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {communities.map((item, idx) => (
              <View
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
              >
                <View className="flex-row items-center">
                  <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                    {item.logo_url ? (
                      <Image
                        source={{ uri: item.logo_url }}
                        className="h-full w-full"
                        resizeMode="contain"
                      />
                    ) : (
                      <Text className="text-xs font-extrabold text-violet-700">
                        {(item.short_code || item.name.slice(0, 3)).toUpperCase()}
                      </Text>
                    )}
                  </View>

                  <View className="ml-3 flex-1">
                    <Text className="text-sm font-extrabold text-slate-900" numberOfLines={1}>
                      {item.short_code ? `${item.short_code} • ${item.name}` : item.name}
                    </Text>
                    <Text className="text-xs text-slate-500" numberOfLines={1}>
                      {[item.chapter_name, item.designation].filter(Boolean).join(' • ') ||
                        'Member'}
                    </Text>
                    {!item.is_visible ? (
                      <Text className="mt-0.5 text-[10px] font-bold text-amber-600">
                        Hidden from public card
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View className="mt-3 flex-row items-center justify-between border-t border-slate-100 pt-2.5">
                  <View className="flex-row items-center gap-1.5">
                    <Pressable
                      onPress={() => handleMove(idx, 'up')}
                      disabled={idx === 0}
                      className="rounded-lg bg-slate-100 p-1.5"
                    >
                      <Ionicons
                        name="arrow-up"
                        size={14}
                        color={idx === 0 ? '#cbd5e1' : '#334155'}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => handleMove(idx, 'down')}
                      disabled={idx === communities.length - 1}
                      className="rounded-lg bg-slate-100 p-1.5"
                    >
                      <Ionicons
                        name="arrow-down"
                        size={14}
                        color={idx === communities.length - 1 ? '#cbd5e1' : '#334155'}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => handleToggleVisible(item)}
                      className="rounded-lg bg-slate-100 px-2.5 py-1.5 flex-row items-center"
                    >
                      <Ionicons
                        name={item.is_visible ? 'eye-outline' : 'eye-off-outline'}
                        size={14}
                        color={item.is_visible ? '#2563eb' : '#64748b'}
                      />
                      <Text className="ml-1 text-[11px] font-semibold text-slate-700">
                        {item.is_visible ? 'Visible' : 'Hidden'}
                      </Text>
                    </Pressable>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() => openEditForm(item)}
                      className="rounded-lg bg-blue-50 px-2.5 py-1.5"
                    >
                      <Text className="text-xs font-bold text-blue-700">Edit</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleDelete(item)}
                      className="rounded-lg bg-red-50 px-2.5 py-1.5"
                    >
                      <Text className="text-xs font-bold text-red-600">Delete</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </SectionCard>

      {/* Publishing Workflow Actions */}
      <View className="gap-2.5">
        <Button
          title={card.status === 'published' ? 'Save & Update Live Card' : 'Save & Publish Live'}
          loading={savingSettings}
          onPress={() => handleSaveSettings('publish')}
        />
        <Button
          title="Save as Draft"
          variant="outline"
          loading={savingSettings}
          onPress={() => handleSaveSettings('draft')}
        />
        <Button
          title="Back to Card Hub"
          variant="secondary"
          onPress={() => router.back()}
        />
      </View>

      {/* Add / Edit Membership Modal */}
      <Modal visible={formOpen} animationType="slide" presentationStyle="pageSheet">
        <ScrollView className="flex-1 bg-white" contentContainerClassName="p-5 pb-14">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-extrabold text-slate-900">
              {editingItem ? 'Edit Membership' : 'Add Membership'}
            </Text>
            <Pressable
              onPress={() => setFormOpen(false)}
              className="rounded-full bg-slate-100 p-2"
            >
              <Ionicons name="close" size={20} color="#334155" />
            </Pressable>
          </View>

          {!editingItem ? (
            <View className="mb-4">
              <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quick Suggestions (or type any custom group)
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {COMMUNITY_SUGGESTIONS.map((s) => (
                  <Pressable
                    key={s.short_code}
                    onPress={() => {
                      setShortCode(s.short_code);
                      setName(s.name);
                      if (s.website_url) setWebsiteUrl(s.website_url);
                    }}
                    className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5"
                  >
                    <Text className="text-xs font-bold text-violet-800">
                      {s.short_code}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Logo Upload & Preview */}
          <View className="mb-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
            <Text className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              Community Logo
            </Text>
            <View className="flex-row items-center gap-3">
              <View className="h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5">
                {uploadingLogo ? (
                  <ActivityIndicator size="small" color="#7c3aed" />
                ) : logoUrl ? (
                  <Image
                    source={{ uri: logoUrl }}
                    className="h-full w-full"
                    resizeMode="contain"
                  />
                ) : (
                  <Ionicons name="image-outline" size={24} color="#94a3b8" />
                )}
              </View>
              <View className="flex-1 gap-1.5">
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={handlePickLogo}
                    className="flex-1 items-center rounded-xl bg-violet-600 py-2"
                  >
                    <Text className="text-xs font-bold text-white">Upload & Crop</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleOpenExistingLogos}
                    className="flex-1 items-center rounded-xl border border-slate-300 bg-white py-2"
                  >
                    <Text className="text-xs font-bold text-slate-700">My Uploads</Text>
                  </Pressable>
                </View>
                {logoUrl ? (
                  <Pressable onPress={() => setLogoUrl('')}>
                    <Text className="text-[11px] font-semibold text-red-500">
                      Remove Logo
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
            <TextInput
              placeholder="Or paste HTTPS logo image URL"
              placeholderTextColor="#94a3b8"
              value={logoUrl}
              onChangeText={setLogoUrl}
              autoCapitalize="none"
              className="mt-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
            />
          </View>

          <Input
            label="Community / Association Name"
            required
            placeholder="e.g. Business Network International"
            value={name}
            onChangeText={setName}
          />
          <Input
            label="Short Code / Acronym (Optional)"
            placeholder="e.g. BNI, CREDAI, Rotary"
            value={shortCode}
            onChangeText={setShortCode}
          />
          <Input
            label="Chapter / Branch Name (Optional)"
            placeholder="e.g. Srishti Chapter, Sangli Chapter"
            value={chapterName}
            onChangeText={setChapterName}
          />
          <Input
            label="Designation / Position (Optional)"
            placeholder="e.g. Member, President, Director"
            value={designation}
            onChangeText={setDesignation}
          />
          <Input
            label="Member Name (Optional)"
            placeholder="e.g. Atharv Patil"
            value={memberName}
            onChangeText={setMemberName}
          />
          <Input
            label="Membership Start Year (Optional)"
            placeholder="e.g. 2022"
            keyboardType="number-pad"
            value={startYear}
            onChangeText={setStartYear}
          />
          <Input
            label="Community Website URL (Optional)"
            placeholder="e.g. https://www.bni.com"
            autoCapitalize="none"
            value={websiteUrl}
            onChangeText={setWebsiteUrl}
          />
          <Input
            label="Membership Description (Optional)"
            multiline
            placeholder="Brief note about your role or association..."
            value={description}
            onChangeText={setDescription}
          />
          <Input
            label="Membership ID (Private by default)"
            placeholder="e.g. BNI-2024-8812"
            value={membershipId}
            onChangeText={setMembershipId}
          />

          <View className="mb-3 flex-row items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <View className="flex-1 pr-3">
              <Text className="text-xs font-bold text-slate-900">
                Show Membership ID Publicly
              </Text>
              <Text className="text-[11px] text-slate-500">
                Off by default for your privacy
              </Text>
            </View>
            <Switch value={showMembershipId} onValueChange={setShowMembershipId} />
          </View>

          <View className="mb-5 flex-row items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <View className="flex-1 pr-3">
              <Text className="text-xs font-bold text-slate-900">Visible on Card</Text>
              <Text className="text-[11px] text-slate-500">
                Toggle off to temporarily hide this membership
              </Text>
            </View>
            <Switch value={isVisible} onValueChange={setIsVisible} />
          </View>

          <Button
            title={editingItem ? 'Save Changes' : 'Add Membership'}
            loading={submittingForm}
            onPress={handleSaveMembership}
          />
        </ScrollView>
      </Modal>

      {/* Pick Existing Uploaded Image Modal */}
      <Modal visible={pickerOpen} animationType="fade" transparent>
        <View className="flex-1 justify-center bg-black/60 p-5">
          <View className="max-h-[70%] rounded-3xl bg-white p-5">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-extrabold text-slate-900">
                Select Uploaded Image
              </Text>
              <Pressable onPress={() => setPickerOpen(false)}>
                <Ionicons name="close" size={22} color="#334155" />
              </Pressable>
            </View>
            {existingLogos.length === 0 ? (
              <Text className="py-6 text-center text-xs text-slate-500">
                No previously uploaded images found.
              </Text>
            ) : (
              <ScrollView>
                <View className="flex-row flex-wrap gap-3">
                  {existingLogos.map((img) => (
                    <Pressable
                      key={img.url}
                      onPress={() => {
                        setLogoUrl(img.url);
                        setPickerOpen(false);
                      }}
                      className="h-20 w-20 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-1"
                    >
                      <Image
                        source={{ uri: img.url }}
                        className="h-full w-full"
                        resizeMode="contain"
                      />
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Public Card Preview Modal */}
      <Modal visible={showPreviewModal} animationType="slide" presentationStyle="pageSheet">
        <ScrollView className="flex-1 bg-slate-50" contentContainerClassName="p-4 pb-12">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-base font-extrabold text-slate-900">
              Live Card Preview
            </Text>
            <Pressable
              onPress={() => setShowPreviewModal(false)}
              className="rounded-full bg-white p-2 shadow-xs"
            >
              <Ionicons name="close" size={20} color="#334155" />
            </Pressable>
          </View>
          <CardPreview card={previewCard} />
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}
