// AutocompleteField.tsx — a single-line text field with inline "ghost text" autocomplete. As she
// types, a greyed completion is shown after the caret; Tab / Enter / tapping ⇥ accepts it. Suffixes
// come instantly from a local candidate pool (her foods, a restaurant's menu) and are upgraded by a
// debounced AI completion when one is provided. Web/PWA is the target; alignment relies on the ghost
// using the SAME font as the input so the typed part's width matches exactly.

import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Control, font, FontSize, Radius, useTheme } from '../theme';
import { FieldLabel, T } from './primitives';

const FZ = FontSize.body;

export function AutocompleteField({
  value,
  onChangeText,
  placeholder,
  label,
  autoFocus,
  candidates = [],
  fetchCompletion,
  onSubmit,
  minChars = 2,
  showDropdown = false,
  autoCapitalize = 'sentences',
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  label?: string;
  autoFocus?: boolean;
  candidates?: string[];
  fetchCompletion?: (text: string) => Promise<string>;
  onSubmit?: () => void;
  minChars?: number;
  /** show a tap-to-pick list of matching candidates below the field (e.g. saved restaurants). */
  showDropdown?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}) {
  const t = useTheme();
  const [aiSuffix, setAiSuffix] = useState('');
  const [focused, setFocused] = useState(false);
  const cache = useRef<Map<string, string>>(new Map());
  const fetchRef = useRef(fetchCompletion);
  fetchRef.current = fetchCompletion;

  const v = value;
  const lv = v.toLowerCase();
  // instant local prefix completion from her own data (free, no network)
  let localSuffix = '';
  if (v.trim().length >= minChars) {
    for (const c of candidates) {
      if (c.length > v.length && c.toLowerCase().startsWith(lv)) {
        const suf = c.slice(v.length);
        if (!localSuffix || suf.length < localSuffix.length) localSuffix = suf;
      }
    }
  }

  // Debounced AI completion — only when there's NO local match, only after she pauses (500ms), and
  // cached per input, so typing makes at most one call per distinct pause (often zero).
  useEffect(() => {
    setAiSuffix('');
    const fn = fetchRef.current;
    if (!fn || localSuffix || v.trim().length < Math.max(3, minChars)) return;
    const key = v.trim().toLowerCase();
    if (cache.current.has(key)) {
      setAiSuffix(cache.current.get(key) || '');
      return;
    }
    let alive = true;
    const id = setTimeout(async () => {
      try {
        const s = (await fn(v)) || ''; // keep leading space — it's the word boundary
        cache.current.set(key, s);
        if (alive) setAiSuffix(s);
      } catch {
        /* autocomplete fails silently */
      }
    }, 500);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [v, localSuffix, minChars]);

  const suffix = aiSuffix || localSuffix;
  // tap-to-pick list of saved candidates matching what she's typed (e.g. restaurants)
  const matches =
    showDropdown && focused && v.trim().length >= 1
      ? candidates.filter((c) => c.toLowerCase().includes(lv) && c.toLowerCase() !== lv).slice(0, 6)
      : [];
  const accept = () => {
    if (suffix) {
      onChangeText(value + suffix);
      setAiSuffix('');
    }
  };

  const onKeyPress = (e: any) => {
    const k = e?.nativeEvent?.key;
    if (suffix && (k === 'Tab' || k === 'Enter')) {
      if (k === 'Tab' && typeof e.preventDefault === 'function') e.preventDefault();
      accept();
    }
  };

  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: t.surface,
          borderWidth: 1,
          borderColor: suffix || focused ? t.accentInk : t.lineStrong,
          borderRadius: Radius.field,
          paddingHorizontal: 14,
          minHeight: Control,
          ...(focused ? { outlineStyle: 'solid' as const, outlineWidth: 2, outlineOffset: -1, outlineColor: t.accentInk } : null),
        }}
      >
        {/* ghost: typed part transparent (same glyphs → exact width), suffix grey */}
        {suffix ? (
          <T numberOfLines={1} size={FZ} style={{ position: 'absolute', left: 14, right: 58 }}>
            <T size={FZ} color="transparent">
              {value}
            </T>
            <T size={FZ} color={t.muted}>
              {suffix}
            </T>
          </T>
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onKeyPress={onKeyPress}
          onSubmitEditing={() => (suffix ? accept() : onSubmit?.())}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          accessibilityLabel={label}
          placeholder={placeholder}
          placeholderTextColor={t.muted}
          autoFocus={autoFocus}
          autoCapitalize={autoCapitalize}
          returnKeyType="done"
          style={{ flex: 1, minWidth: 0, padding: 0, ...font(400), fontSize: FZ, color: t.ink, backgroundColor: 'transparent', outlineWidth: 0 }}
        />
        {suffix ? (
          <Pressable onPress={accept} style={{ marginLeft: 8, marginRight: -13, marginVertical: -1, width: Control, height: Control, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: t.accentSoft }}>
            <T w={700} size={13} color={t.accentInk}>
              ⇥
            </T>
          </Pressable>
        ) : null}
      </View>
      {matches.length ? (
        <View style={{ marginTop: 4, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: Radius.field, overflow: 'hidden' }}>
          {matches.map((c, i) => (
            <Pressable
              key={c}
              onPress={() => {
                onChangeText(c);
                setFocused(false);
              }}
              style={{ minHeight: Control, justifyContent: 'center', paddingHorizontal: 14, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: t.line }}
            >
              <T size={15}>
                {c}
              </T>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
