// StatusBadge: a small pill showing a listing's status (DESIGN.md "StatusBadge").
//   <StatusBadge status="Active" />
// Active = lime with dark-green text (brand rule), the others use calm colours.
import { Text } from 'react-native';
import { fonts, makeStyles, radius } from '../theme';

export default function StatusBadge({ status }) {
  const styles = useStyles();
  return <Text style={[styles.badge, styles[status] || styles.Sold]}>{status}</Text>;
}

const useStyles = makeStyles((t) => ({
  badge: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontFamily: fonts.bold,
    borderRadius: radius.sm,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  Active: { backgroundColor: t.accent, color: t.onAccent },
  Reserved: { backgroundColor: t.warningBg, color: t.warningText },
  Sold: { backgroundColor: t.surfaceAlt, color: t.soldBadge },
  Hidden: { backgroundColor: t.dangerBg, color: t.danger },
  Expired: { backgroundColor: t.surfaceAlt, color: t.textMuted },
}));
