import type { BusinessCard } from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import {
  copyTextToClipboard,
  downloadCardPdfFile,
  downloadQrCodePng,
  openPublicUrl,
  saveContactVcfFile,
  shareCardNative,
  shareCardViaWhatsApp,
  shareQrCodeBase64Image,
} from '../services/share.service';
import { Button } from './ui/Button';

interface QRCodePanelProps {
  card: BusinessCard;
  publicUrl: string;
}

const ECC_LEVELS = ['M', 'Q', 'H'] as const;

export function QRCodePanel({ card, publicUrl }: QRCodePanelProps) {
  const qrRef = useRef<{ toDataURL?: (cb: (data: string) => void) => void } | null>(null);
  const [copied, setCopied] = useState(false);
  const [sharingQr, setSharingQr] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [savingVcf, setSavingVcf] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [qrVersion, setQrVersion] = useState(0);

  const isLive = card.status === 'published';
  const eccLevel = ECC_LEVELS[qrVersion % ECC_LEVELS.length];

  const handleCopy = async () => {
    await copyTextToClipboard(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsAppShare = async () => {
    try {
      await shareCardViaWhatsApp({
        cardName: card.full_name,
        jobTitle: card.job_title,
        company: card.company,
        publicUrl,
      });
    } catch (err) {
      Alert.alert('Share Failed', err instanceof Error ? err.message : 'Unable to open WhatsApp');
    }
  };

  const handleShareQrImage = () => {
    if (!qrRef.current?.toDataURL) {
      Alert.alert('Unavailable', 'QR code image export is not ready yet.');
      return;
    }
    setSharingQr(true);
    qrRef.current.toDataURL(async (data) => {
      try {
        await shareQrCodeBase64Image(data, card.slug || card.id);
      } catch (err) {
        Alert.alert('QR Share Error', err instanceof Error ? err.message : 'Could not share QR');
      } finally {
        setSharingQr(false);
      }
    });
  };

  const handleDownloadPng = () => {
    if (!qrRef.current?.toDataURL) {
      Alert.alert('Unavailable', 'QR code PNG export is not ready yet.');
      return;
    }
    setDownloadingPng(true);
    qrRef.current.toDataURL(async (data) => {
      try {
        await downloadQrCodePng(data, card.slug || card.id);
      } catch (err) {
        Alert.alert('Download Error', err instanceof Error ? err.message : 'Could not download PNG');
      } finally {
        setDownloadingPng(false);
      }
    });
  };

  const handleRegenerateQr = () => {
    setQrVersion((v) => v + 1);
  };

  const handleSaveContact = async () => {
    setSavingVcf(true);
    try {
      await saveContactVcfFile(card, publicUrl);
    } catch (err) {
      Alert.alert('Save Contact Failed', err instanceof Error ? err.message : 'Could not export VCF');
    } finally {
      setSavingVcf(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadCardPdfFile(card, publicUrl);
    } catch (err) {
      Alert.alert('PDF Export Failed', err instanceof Error ? err.message : 'Could not generate PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleOpenWebsite = async () => {
    try {
      await openPublicUrl(publicUrl);
    } catch (err) {
      Alert.alert('Unable to Open', err instanceof Error ? err.message : 'Could not open URL');
    }
  };

  return (
    <View className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-base font-bold text-slate-900">Public Website & QR Code</Text>
          <Text className="mt-0.5 text-xs text-slate-500">
            {isLive
              ? 'Your website is live and ready to share'
              : 'Publish this card to activate your public URL'}
          </Text>
        </View>
        <View
          className={`rounded-full px-2.5 py-1 ${
            isLive ? 'bg-emerald-100' : 'bg-slate-100'
          }`}
        >
          <Text
            className={`text-[11px] font-bold ${
              isLive ? 'text-emerald-700' : 'text-slate-600'
            }`}
          >
            {isLive ? 'ONLINE' : 'OFFLINE'}
          </Text>
        </View>
      </View>

      {/* QR Box */}
      <View className="my-5 items-center justify-center rounded-2xl bg-slate-50 py-6">
        <View className="rounded-2xl bg-white p-4 shadow-sm">
          <QRCode
            key={qrVersion}
            value={publicUrl}
            size={180}
            ecl={eccLevel}
            color="#0f172a"
            backgroundColor="#ffffff"
            getRef={(c) => {
              qrRef.current = c;
            }}
          />
        </View>
        <View className="mt-3 flex-row items-center gap-3">
          <Text className="text-xs font-medium text-slate-500">
            Scan to open digital card (ECC {eccLevel})
          </Text>
          <Pressable
            onPress={handleRegenerateQr}
            className="flex-row items-center rounded-full border border-slate-200 bg-white px-2.5 py-1"
          >
            <Ionicons name="refresh-outline" size={12} color="#2563eb" />
            <Text className="ml-1 text-[11px] font-bold text-blue-600">Regenerate</Text>
          </Pressable>
        </View>
      </View>

      {/* URL Pill */}
      <Pressable
        onPress={handleCopy}
        className="mb-4 flex-row items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3"
      >
        <View className="mr-2 flex-1">
          <Text className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Public Card URL
          </Text>
          <Text className="mt-0.5 text-xs font-semibold text-blue-700" numberOfLines={1}>
            {publicUrl}
          </Text>
        </View>
        <View className="flex-row items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
          <Ionicons
            name={copied ? 'checkmark' : 'copy-outline'}
            size={14}
            color={copied ? '#059669' : '#334155'}
          />
          <Text
            className={`ml-1 text-xs font-semibold ${
              copied ? 'text-emerald-600' : 'text-slate-700'
            }`}
          >
            {copied ? 'Copied!' : 'Copy Public URL'}
          </Text>
        </View>
      </Pressable>

      {/* Action Buttons */}
      <View className="gap-2.5">
        <Button
          title="Share on WhatsApp"
          variant="whatsapp"
          icon={<Ionicons name="logo-whatsapp" size={18} color="#ffffff" />}
          onPress={handleWhatsAppShare}
        />

        <View className="flex-row gap-2.5">
          <Button
            title="Download PNG"
            variant="outline"
            className="flex-1"
            loading={downloadingPng}
            icon={<Ionicons name="download-outline" size={16} color="#0f172a" />}
            onPress={handleDownloadPng}
          />
          <Button
            title="Share QR Code"
            variant="purple"
            className="flex-1"
            loading={sharingQr}
            icon={<Ionicons name="qr-code-outline" size={16} color="#ffffff" />}
            onPress={handleShareQrImage}
          />
        </View>

        <View className="flex-row gap-2.5">
          <Button
            title="Share Card"
            variant="primary"
            className="flex-1"
            icon={<Ionicons name="share-social-outline" size={16} color="#ffffff" />}
            onPress={() =>
              shareCardNative({ cardName: card.full_name, publicUrl }).catch(() => {})
            }
          />
          <Button
            title="Save Contact"
            variant="outline"
            className="flex-1"
            loading={savingVcf}
            icon={<Ionicons name="person-add-outline" size={16} color="#0f172a" />}
            onPress={handleSaveContact}
          />
        </View>

        <View className="flex-row gap-2.5">
          <Button
            title="Download PDF"
            variant="outline"
            className="flex-1"
            loading={downloadingPdf}
            icon={<Ionicons name="document-text-outline" size={16} color="#0f172a" />}
            onPress={handleDownloadPdf}
          />
          {isLive ? (
            <Button
              title="Open Website"
              variant="secondary"
              className="flex-1"
              icon={<Ionicons name="open-outline" size={16} color="#ffffff" />}
              onPress={handleOpenWebsite}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}
