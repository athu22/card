import {
  buildCardPdfContent,
  buildVCardContent,
  buildWhatsAppShareUrl,
  type BusinessCard,
} from '@smartcard/shared';
import * as Clipboard from 'expo-clipboard';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Linking, Platform, Share } from 'react-native';

export async function copyTextToClipboard(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
}

export async function openPublicUrl(url: string): Promise<void> {
  const supported = await Linking.canOpenURL(url);
  if (!supported) {
    throw new Error(`Cannot open URL: ${url}`);
  }
  await Linking.openURL(url);
}

export async function shareCardViaWhatsApp(params: {
  cardName: string;
  jobTitle?: string | null;
  company?: string | null;
  publicUrl: string;
  customMessage?: string;
}): Promise<void> {
  const waUrl = buildWhatsAppShareUrl(params);
  const canOpen = await Linking.canOpenURL(waUrl);
  if (canOpen) {
    await Linking.openURL(waUrl);
    return;
  }

  // Fallback to native share sheet if WhatsApp URL scheme is unavailable on simulator
  await Share.share({
    message:
      params.customMessage ||
      `Hello, here is my digital business card:\n${params.publicUrl}`,
    url: params.publicUrl,
  });
}

export async function shareCardNative(params: {
  cardName: string;
  publicUrl: string;
}): Promise<void> {
  await Share.share({
    title: `${params.cardName} — Digital Business Card`,
    message: `Hello, here is my digital business card:\n${params.publicUrl}`,
    url: params.publicUrl,
  });
}

function triggerWebDownload(content: BlobPart, mimeType: string, filename: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function shareQrCodeBase64Image(
  base64PngData: string,
  slug: string
): Promise<void> {
  const cleanBase64 = base64PngData.replace(/^data:image\/\w+;base64,/, '');

  if (Platform.OS === 'web') {
    const bytes = Uint8Array.from(atob(cleanBase64), (c) => c.charCodeAt(0));
    triggerWebDownload(bytes, 'image/png', `smartcard-${slug}-qr.png`);
    return;
  }

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing files is not supported on this device');
  }

  const qrFile = new File(Paths.cache, `smartcard-${slug}-qr.png`);
  qrFile.create({ overwrite: true });
  await qrFile.write(cleanBase64, { encoding: 'base64' });

  await Sharing.shareAsync(qrFile.uri, {
    mimeType: 'image/png',
    dialogTitle: 'Share Digital Business Card QR Code',
    UTI: 'public.png',
  });
}

export async function downloadQrCodePng(
  base64PngData: string,
  slug: string
): Promise<string> {
  const cleanBase64 = base64PngData.replace(/^data:image\/\w+;base64,/, '');
  const filename = `smartcard-${slug}-qr.png`;

  if (Platform.OS === 'web') {
    const bytes = Uint8Array.from(atob(cleanBase64), (c) => c.charCodeAt(0));
    triggerWebDownload(bytes, 'image/png', filename);
    return filename;
  }

  const qrFile = new File(Paths.document, filename);
  qrFile.create({ overwrite: true });
  await qrFile.write(cleanBase64, { encoding: 'base64' });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(qrFile.uri, {
      mimeType: 'image/png',
      dialogTitle: 'Save QR Code PNG',
      UTI: 'public.png',
    });
  }

  return qrFile.uri;
}

export async function saveContactVcfFile(
  card: BusinessCard,
  publicUrl: string
): Promise<void> {
  const vcfContent = buildVCardContent(card, publicUrl);
  const filename = `${card.slug || card.id}.vcf`;

  if (Platform.OS === 'web') {
    triggerWebDownload(vcfContent, 'text/vcard;charset=utf-8', filename);
    return;
  }

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Contact export is not supported on this device');
  }

  const vcfFile = new File(Paths.cache, filename);
  vcfFile.create({ overwrite: true });
  await vcfFile.write(vcfContent);

  await Sharing.shareAsync(vcfFile.uri, {
    mimeType: 'text/vcard',
    dialogTitle: `Save ${card.full_name} Contact (.vcf)`,
    UTI: 'public.vcard',
  });
}

export async function downloadCardPdfFile(
  card: BusinessCard,
  publicUrl: string
): Promise<void> {
  const pdfContent = buildCardPdfContent(card, publicUrl);
  const filename = `${card.slug || card.id}-card.pdf`;

  if (Platform.OS === 'web') {
    triggerWebDownload(pdfContent, 'application/pdf', filename);
    return;
  }

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('PDF export is not supported on this device');
  }

  const pdfFile = new File(Paths.document, filename);
  pdfFile.create({ overwrite: true });
  await pdfFile.write(pdfContent);

  await Sharing.shareAsync(pdfFile.uri, {
    mimeType: 'application/pdf',
    dialogTitle: `${card.full_name} Digital Business Card (PDF)`,
    UTI: 'com.adobe.pdf',
  });
}
