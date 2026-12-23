import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { useFonts } from 'expo-font';
import { Fredoka_400Regular } from '@expo-google-fonts/fredoka/400Regular';
import { Fredoka_500Medium } from '@expo-google-fonts/fredoka/500Medium';
import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { MedievalSharp_400Regular } from '@expo-google-fonts/medievalsharp/400Regular';
import { ui as s } from '../styles/ui';
import { WorkspaceProvider } from '../workspace/Workspace';

export default function Layout() {
  const [loaded, error] = useFonts({
    Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold, MedievalSharp_400Regular,
  });
  if (!loaded && !error) return <View style={s.center}><ActivityIndicator /></View>;
  return <WorkspaceProvider>
    <StatusBar style="dark" />
    <Stack id={undefined} screenOptions={{ headerShown: false, contentStyle: s.shell }} />
  </WorkspaceProvider>;
}
