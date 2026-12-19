import { StyleSheet, Text } from 'react-native';
import Screen from '../components/Screen';
import colors from '../constants/colors';

export default function HomeScreen() {
  return (
    <Screen>
      <Text style={styles.title}>StoryOnMobile</Text>
      <Text style={styles.subtitle}>Welcome to your mobile workspace.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 16, color: colors.muted, marginTop: 8 },
});
