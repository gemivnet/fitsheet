// forms.tsx — small form primitives (TextField, bottom Sheet) used by the data-entry screens.

import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { Control, FontSize, Media, Radius, Space, font, useTheme } from '../theme';
import { FieldLabel, LinkButton, T } from './primitives';

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  suffix,
  autoFocus,
}: {
  label?: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  suffix?: string;
  autoFocus?: boolean;
}) {
  const t = useTheme();
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={{ marginBottom: Space[3] }}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Space[2],
          minHeight: Control,
          backgroundColor: t.surface,
          borderWidth: 1,
          borderColor: focused ? t.accentInk : t.lineStrong,
          borderRadius: Radius.field,
          paddingHorizontal: Space[3],
          // the ring goes round the whole field, as ss-input does, not round the bare input inside it
          ...(focused ? { outlineStyle: 'solid' as const, outlineWidth: 2, outlineOffset: -1, outlineColor: t.accentInk } : null),
        }}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={t.muted}
          keyboardType={keyboardType}
          multiline={multiline}
          autoFocus={autoFocus}
          accessibilityLabel={label}
          style={[
            font(400),
            { flex: 1, minWidth: 0, fontSize: FontSize.body, color: t.ink, paddingVertical: Space[2], outlineWidth: 0, minHeight: multiline ? 88 : undefined, textAlignVertical: multiline ? 'top' : 'center' },
          ]}
        />
        {suffix ? (
          <T size={FontSize.small} color={t.muted}>
            {suffix}
          </T>
        ) : null}
      </View>
    </View>
  );
}

export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: Media.scrim }} onPress={onClose} />
        <View
          style={[
            { backgroundColor: t.surface, borderTopLeftRadius: Radius.card, borderTopRightRadius: Radius.card, paddingHorizontal: Space[5], paddingTop: Space[3], paddingBottom: Space[6], maxHeight: '88%' },
            t.shadowFloat,
          ]}
        >
          <View style={{ alignItems: 'center', marginBottom: Space[1] }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: t.line }} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Space[3], marginBottom: Space[3] }}>
            <T w={700} size={FontSize.lead} style={{ flexShrink: 1 }}>
              {title}
            </T>
            <LinkButton onPress={onClose} size={FontSize.body}>
              Close
            </LinkButton>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={{ marginHorizontal: -4 }} // room for the outlines, which a scroll view would cut off
            contentContainerStyle={{ paddingHorizontal: 4 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
