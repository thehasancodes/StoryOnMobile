import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppState, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from './Header';
import Drawer from './Drawer';
import { AuthScreen } from '../../screens/management/Settings';
import { ui as s } from '../../styles/ui';
import { useWorkspace } from '../../workspace/Workspace';
import { edit, go } from '../../navigation/navigation';

// Keep the drawer mounted until its closing animation finishes.
export default function Screen({ title, children, scrollRef = undefined, onMembers = undefined, scroll = true, refreshable = false }) {
  const { data, user, summary, refresh, refreshing } = useWorkspace();
  const enabled = !!user && refreshable;
  useFocusEffect(useCallback(() => {
    if (!enabled) return;
    const update = () => refresh(title, true);
    update();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') update();
    });
    return () => subscription.remove();
  }, [enabled, refresh, title]));
  const [menu, setMenu] = useState(false);
  const pendingNavigation = useRef(null);
  const finishNavigation = useCallback(() => {
    const target = pendingNavigation.current;
    pendingNavigation.current = null;
    if (target) go(target);
  }, []);
  if (!user) return <AuthScreen />;
  return <SafeAreaView edges={['bottom', 'left', 'right']} style={s.shell}>
    <Header title={title} onMenu={() => setMenu(true)} onNotifications={() => go('Notifications')}
      onProfile={() => go('Account')} onMembers={onMembers || (() => go('Team'))}
      onSearch={() => go('Search')} onNew={() => edit('items')} members={data.members} activeMembers={summary.activeMembers}
      unread={data.notifications.some(n => !n.read)} />
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {scroll ? <ScrollView ref={scrollRef}
        refreshControl={enabled ? <RefreshControl refreshing={refreshing} onRefresh={() => refresh(title)} /> : undefined} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
        {children}
      </ScrollView> : <View style={s.flex}>{children}</View>}
    </KeyboardAvoidingView>
    <Drawer user={user} open={menu} active={title} name={data.settings.name} onClose={() => setMenu(false)} onClosed={finishNavigation}
      onNavigate={name => { pendingNavigation.current = name !== title ? name : null; setMenu(false); }} />
  </SafeAreaView>;
}
