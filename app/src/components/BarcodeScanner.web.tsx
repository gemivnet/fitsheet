// BarcodeScanner.web.tsx — live barcode scanning in the browser via ZXing + getUserMedia.
// Works in iOS Safari, but ONLY over HTTPS (a browser rule). Renders a real <video> element,
// which is fine inside the react-native-web build.
//
// The camera is started ONLY after an explicit tap. iOS standalone PWAs don't persist camera
// permission, so auto-starting would prompt on every visit — tap-to-start keeps it intentional.

import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { Media, Radius, useTheme } from '../theme';
import { Icon } from './Icon';
import { LinkButton, T } from './primitives';

export function BarcodeScanner({ onScan }: { onScan: (code: string) => void }) {
  const t = useTheme();
  const videoRef = useRef<any>(null);
  const controlsRef = useRef<any>(null);
  const last = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const [started, setStarted] = useState(false);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!started) return;
    setLive(false);
    let cancelled = false;
    const g: any = globalThis as any;
    if (typeof g.window !== 'undefined' && g.window.isSecureContext === false) {
      setError('Camera needs a secure (https://) connection to scan.');
      return;
    }
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.CODE_128,
    ]);
    const reader = new BrowserMultiFormatReader(hints);
    (async () => {
      try {
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' } } },
          videoRef.current,
          (result: any) => {
            if (!result || cancelled) return;
            const code = result.getText();
            const now = Date.now();
            if (code !== last.current.code || now - last.current.at > 2500) {
              last.current = { code, at: now };
              onScan(code);
            }
          },
        );
        controlsRef.current = controls;
        if (!cancelled) setLive(true);
      } catch (e: any) {
        const msg = String(e?.message ?? e);
        setError(
          msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('denied')
            ? 'Camera permission was denied. To scan again, allow Camera for this app in your phone’s Settings (Settings → Apps → your browser, or Settings → Safari → Camera), then come back. The Find tab works in the meantime.'
            : 'Could not start the camera — the Find tab works in the meantime.',
        );
        setStarted(false);
      }
    })();
    return () => {
      cancelled = true;
      try {
        controlsRef.current?.stop();
      } catch {
        /* noop */
      }
      controlsRef.current = null;
    };
  }, [started, onScan]);

  if (error) {
    return (
      <View style={{ padding: 16, borderRadius: Radius.field, backgroundColor: t.sunken, gap: 12 }}>
        <T w={600} size={15} color={t.ink2} style={{ lineHeight: 21 }}>
          {error}
        </T>
        <LinkButton
          onPress={() => {
            setError(null);
            setStarted(true);
          }}
          style={{ alignSelf: 'flex-start' }}
        >
          Try again
        </LinkButton>
      </View>
    );
  }

  if (!started) {
    return (
      <Pressable
        onPress={() => setStarted(true)}
        style={{ height: 280, borderRadius: Radius.card, backgroundColor: t.sunken, borderWidth: 1, borderColor: t.lineStrong, alignItems: 'center', justifyContent: 'center', gap: 12 }}
      >
        <View style={{ width: 64, height: 64, borderRadius: Radius.full, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="camera" size={30} color={t.onAccent} />
        </View>
        <T w={700} size={15} color={t.accentInk}>
          Tap to start camera
        </T>
        <T w={400} size={13} color={t.muted} style={{ textAlign: 'center', maxWidth: 240 }}>
          We only turn the camera on when you’re ready to scan.
        </T>
      </Pressable>
    );
  }

  return (
    <View style={{ height: 280, borderRadius: Radius.card, overflow: 'hidden', backgroundColor: Media.bg }}>
      {React.createElement('video', {
        ref: videoRef,
        autoPlay: true,
        muted: true,
        playsInline: true,
        style: { width: '100%', height: '100%', objectFit: 'cover' },
      } as any)}
      {!live ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <T w={700} size={15} color={Media.fg}>
            Starting camera…
          </T>
        </View>
      ) : null}
    </View>
  );
}
