// import { StatusBar } from 'expo-status-bar';
// import { SafeAreaProvider } from 'react-native-safe-area-context';
// import HomeScreen from './src/screens/HomeScreen';

// export default function App() {
//   return (
//     <SafeAreaProvider>
//       <StatusBar style="dark" />
//       <HomeScreen />
//     </SafeAreaProvider>
//   );
// }
import React, { useRef, useState, useMemo } from 'react';
import { View, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import {
  Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold,
} from '@expo-google-fonts/fredoka';
import { MedievalSharp_400Regular } from '@expo-google-fonts/medievalsharp';

import { colors } from './src/theme';
import { projects, initialMembers, initialTasks, BASE_REMAINING, BASE_COMPLETED } from './src/data';
import { useToast } from './src/hooks';

import Header from './src/components/Header';
import Welcome from './src/components/Welcome';
import StatsRow from './src/components/StatsRow';
import CampaignsPanel from './src/components/CampaignsPanel';
import QuestsPanel from './src/components/QuestsPanel';
import TimelinePanel from './src/components/TimelinePanel';
import CalendarPanel from './src/components/CalendarPanel';
import MembersPanel from './src/components/MembersPanel';
import AddMemberModal from './src/components/AddMemberModal';
import Drawer from './src/components/Drawer';
import Toast from './src/components/Toast';

export default function App() {
  const [fontsLoaded] = useFonts({
    Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold, MedievalSharp_400Regular,
  });

  const [tasks, setTasks] = useState(() => initialTasks.map((t) => ({ ...t, done: false })));
  const [members, setMembers] = useState(initialMembers);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const toast = useToast();

  const scrollRef = useRef(null);
  const offsets = useRef({});
  const track = (key) => (e) => { offsets.current[key] = e.nativeEvent.layout.y; };

  const doneCount = useMemo(() => tasks.filter((t) => t.done).length, [tasks]);

  const scrollTo = (key) => {
    setDrawerOpen(false);
    const y = key === 'home' ? 0 : Math.max((offsets.current[key] ?? 0) - 4, 0);
    scrollRef.current?.scrollTo({ y, animated: true });
  };

  const toggleTask = (id) => {
    const t = tasks.find((x) => x.id === id);
    setTasks((prev) => prev.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
    toast.notify(!t.done ? 'Quest completed. Well done!' : 'Quest moved back to your list.');
  };

  const addMember = ({ name, role }) => {
    setMembers((prev) => [...prev, { name, role, status: 'Invited', avatar: '🧑‍🚀', tone: '#ffe4aa' }]);
    setAddOpen(false);
    toast.notify(`${name} added to the demo guild list.`);
  };

  if (!fontsLoaded) {
    return <View style={styles.loading}><ActivityIndicator color={colors.ink} /></View>;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={styles.shell}>
        <Header
          onMenu={() => setDrawerOpen(true)}
          onNotifications={() => toast.notify('You are all caught up on notifications.')}
          onProfile={() => toast.notify('Opening your hero profile…')}
          onMembers={() => scrollTo('members')}
        />

        <ScrollView ref={scrollRef} style={{ flex: 1 }} showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}>
          <Welcome />
          <StatsRow remaining={BASE_REMAINING - doneCount} completed={BASE_COMPLETED + doneCount} />

          <View onLayout={track('projects')}>
            <CampaignsPanel projects={projects}
              onOpenProject={(p) => toast.notify(`Opening ${p.name}…`)}
              onAll={() => toast.notify('Opening all campaigns…')} />
          </View>
          <View onLayout={track('tasks')}>
            <QuestsPanel tasks={tasks} onToggle={toggleTask}
              onViewAll={() => toast.notify('Opening your full quest list…')} />
          </View>
          <View onLayout={track('roadmap')}>
            <TimelinePanel onExplore={() => toast.notify('Opening the guild roadmap…')} />
          </View>
          <View onLayout={track('calendar')}><CalendarPanel /></View>
          <View onLayout={track('members')}>
            <MembersPanel members={members} onAdd={() => setAddOpen(true)} />
          </View>
        </ScrollView>

        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          onHome={() => scrollTo('home')}
          onSettings={() => { setDrawerOpen(false); toast.notify('Settings screen selected — we’ll build this next.'); }}
        />

        <AddMemberModal visible={addOpen} onClose={() => setAddOpen(false)} onSubmit={addMember} />
        <Toast message={toast.message} tick={toast.tick} />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
  shell: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 15, paddingTop: 17, paddingBottom: 40, gap: 17 },
});
