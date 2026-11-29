import { buildWhatsAppShareUrl, type BusinessCard } from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AnimatedEntry } from '../../../src/components/ui/AnimatedEntry';
import { Button } from '../../../src/components/ui/Button';
import { SectionCard } from '../../../src/components/ui/SectionCard';
import { getCardById, getCardPublicUrl } from '../../../src/services/cards.service';
import {
  copyTextToClipboard,
  downloadCardPdfFile,
  openPublicUrl,
  saveContactVcfFile,
  shareCardNative,
} from '../../../src/services/share.service';

export default function ShareCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<BusinessCard | null>(null);
  const [customMessage, setCustomMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [savingVcf, setSavingVcf] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const data = await getCardById(id);
      setCard(data);
      const url = getCardPublicUrl(data.slug || data.id)!;
      setCustomMessage(
        `Hello, here is my digital business card:\n${url}`
      );
    } catch (err) {
      Alert.alert('Load Error', err instanceof Error ? err.message : 'Unable to load card');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading || !card) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const publicUrl = getCardPublicUrl(card.slug || card.id)!;

  const handleCopy = async () => {
    await copyTextToClipboard(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsApp = async () => {
    const waUrl = buildWhatsAppShareUrl({
      cardName: card.full_name,
      jobTitle: card.job_title,
      company: card.company,
      publicUrl,
      customMessage,
    });
    const canOpen = await Linking.canOpenURL(waUrl);
    if (canOpen) {
      await Linking.openURL(waUrl);
    } else {
      await shareCardNative({ cardName: card.full_name, publicUrl });
    }
  };

  return (
    <ScrollView className="flex-1 bg-white" contentContainerClassName="p-4 pb-12">
      <AnimatedEntry delay={0}>
        <SectionCard
          title="Public Website Link"
          subtitle={
            card.status === 'published'
              ? 'Live and ready to share'
              : 'Publish this card so visitors can open this URL'
          }
          icon="globe-outline"
          accent="blue"
          className="mb-4"
        >
          <View className="mb-3 rounded-2xl bg-blue-50/70 p-3.5">
            <Text className="text-xs font-bold text-blue-700">{publicUrl}</Text>
          </View>
          <View className="flex-row gap-2.5">
            <Button
              title={copied ? 'Copied!' : 'Copy Public URL'}
              variant="outline"
              className="flex-1"
              icon={
                <Ionicons
                  name={copied ? 'checkmark' : 'copy-outline'}
                  size={16}
                  color="#0f172a"
                />
              }
              onPress={handleCopy}
            />
            <Button
              title="Open Site"
              variant="secondary"
              className="flex-1"
              icon={<Ionicons name="open-outline" size={16} color="#ffffff" />}
              onPress={() => openPublicUrl(publicUrl).catch(() => {})}
            />
          </View>
        </SectionCard>
      </AnimatedEntry>

      <AnimatedEntry delay={60}>
        <SectionCard
          title="WhatsApp Message"
          subtitle="Customize your greeting before sending"
          icon="logo-whatsapp"
          accent="purple"
          className="mb-5"
        >
          <TextInput
            multiline
            value={customMessage}
            onChangeText={setCustomMessage}
            textAlignVertical="top"
            className="mb-4 min-h-[100px] rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900"
          />

          <View className="gap-2.5">
            <Button
              title="Share on WhatsApp"
              variant="whatsapp"
              icon={<Ionicons name="logo-whatsapp" size={18} color="#ffffff" />}
              onPress={handleWhatsApp}
            />
            <Button
              title="Share QR Code"
              variant="purple"
              icon={<Ionicons name="qr-code-outline" size={18} color="#ffffff" />}
              onPress={() => router.push(`/card/${card.id}/qr`)}
            />
            <Button
              title="Share Card"
              variant="primary"
              icon={<Ionicons name="share-outline" size={18} color="#ffffff" />}
              onPress={() =>
                shareCardNative({ cardName: card.full_name, publicUrl }).catch(() => {})
              }
            />
            <View className="flex-row gap-2.5">
              <Button
                title="Save Contact"
                variant="outline"
                className="flex-1"
                loading={savingVcf}
                icon={<Ionicons name="person-add-outline" size={16} color="#0f172a" />}
                onPress={async () => {
                  setSavingVcf(true);
                  try {
                    await saveContactVcfFile(card, publicUrl);
                  } catch (err) {
                    Alert.alert(
                      'Save Contact Failed',
                      err instanceof Error ? err.message : 'Unable to export VCF'
                    );
                  } finally {
                    setSavingVcf(false);
                  }
                }}
              />
              <Button
                title="Download PDF"
                variant="outline"
                className="flex-1"
                loading={downloadingPdf}
                icon={<Ionicons name="document-text-outline" size={16} color="#0f172a" />}
                onPress={async () => {
                  setDownloadingPdf(true);
                  try {
                    await downloadCardPdfFile(card, publicUrl);
                  } catch (err) {
                    Alert.alert(
                      'PDF Export Failed',
                      err instanceof Error ? err.message : 'Unable to generate PDF'
                    );
                  } finally {
                    setDownloadingPdf(false);
                  }
                }}
              />
            </View>
          </View>
        </SectionCard>
      </AnimatedEntry>
    </ScrollView>
  );
}
