// ReportSheet: the panel that slides up to report a listing, a user or a chat (FR-7.1, FR-6.6).
//   <ReportSheet
//     visible={open}
//     title="Report listing"
//     target={{ product_id: 9 }}          // or { user_id } / { conversation_id }
//     onClose={() => setOpen(false)}
//     onDone={(result) => ...}           // after the report was sent; result.hidden = listing got hidden
//   />
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Button from './Button';
import { REPORT_REASONS, createReport } from '../services/reports';
import { getErrorMessage } from '../services/api';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../theme';

const MAX_NOTE = 500;

export default function ReportSheet({ visible, title = 'Report', target, onClose, onDone }) {
  const t = useAppTheme();
  const styles = useStyles();
  const [reason, setReason] = useState(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  // Start empty every time the sheet opens.
  useEffect(() => {
    if (visible) {
      setReason(null);
      setNote('');
    }
  }, [visible]);

  async function submit() {
    setSending(true);
    try {
      const result = await createReport(target, reason, note.trim());
      onClose();
      Alert.alert('Report sent', result.message);
      if (onDone) onDone(result);
    } catch (err) {
      // 409 = already reported: not really an error, just tell them.
      const already = err.response && err.response.status === 409;
      if (already) onClose();
      Alert.alert(already ? 'Already reported' : 'Could not send report', getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Tapping the dark area closes the sheet */}
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.heading}>{title}</Text>
            <Text style={styles.sub}>Why are you reporting this? Reports are private; the other person is not told who sent them.</Text>

            {/* Reasons: pick one (like radio buttons) */}
            <View style={styles.reasons} accessibilityRole="radiogroup">
              {REPORT_REASONS.map((r) => {
                const selected = reason === r.value;
                return (
                  <Pressable
                    key={r.value}
                    onPress={() => setReason(r.value)}
                    style={[styles.reason, selected && styles.reasonSelected]}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                  >
                    <View style={[styles.radio, selected && styles.radioSelected]}>
                      {selected && <View style={styles.radioDot} />}
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.reasonText}>{r.value}</Text>
                      <Text style={styles.reasonHint}>{r.hint}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Add a note (optional)</Text>
            <TextInput
              style={styles.note}
              value={note}
              onChangeText={setNote}
              placeholder="What happened?"
              placeholderTextColor={t.placeholder}
              multiline
              maxLength={MAX_NOTE}
              textAlignVertical="top"
            />
            <Text style={styles.counter}>
              {note.length}/{MAX_NOTE}
            </Text>

            <View style={styles.buttons}>
              <View style={styles.flex}>
                <Button title="Cancel" variant="secondary" onPress={onClose} disabled={sending} />
              </View>
              <View style={styles.flex}>
                <Button title="Send report" onPress={submit} disabled={!reason} loading={sending} />
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((t) => ({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: t.overlay },
  sheet: {
    maxHeight: '88%',
    backgroundColor: t.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingTop: spacing.md,
  },
  content: { paddingHorizontal: spacing.xxl, paddingBottom: 36, gap: spacing.md },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: t.border, marginBottom: spacing.sm },
  heading: { fontSize: font.heading, fontFamily: fonts.bold, color: t.text },
  sub: { fontSize: font.small, lineHeight: 19, fontFamily: fonts.regular, color: t.textMuted, marginTop: -spacing.xs },
  reasons: { gap: spacing.sm },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border,
  },
  reasonSelected: { borderColor: t.primary, backgroundColor: t.accentTint },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: t.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: t.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: t.primary },
  reasonText: { fontSize: font.body, fontFamily: fonts.medium, color: t.text },
  reasonHint: { fontSize: 12, fontFamily: fonts.regular, color: t.textMuted, marginTop: 1 },
  label: { fontSize: font.small, fontFamily: fonts.medium, color: t.text, marginTop: spacing.xs },
  note: {
    minHeight: 84,
    maxHeight: 140,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.inputBorder,
    backgroundColor: t.background,
    fontSize: font.body,
    fontFamily: fonts.regular,
    color: t.text,
  },
  counter: { alignSelf: 'flex-end', fontSize: 11, fontFamily: fonts.regular, color: t.textMuted, marginTop: -spacing.sm },
  buttons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
}));
