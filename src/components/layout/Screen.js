import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from './Header';
import Drawer from './Drawer';
import { Account } from '../../screens/management/Settings';
import { ui as s } from '../../styles/ui';
import { useWorkspace } from '../../workspace/Workspace';
import { edit, go } from '../../navigation/navigation';

// Keep the drawer mounted until its closing animation finishes.
export default function Screen({ title, children, scrollRef = undefined, onMembers = undefined, scroll = true }) {
  const { data, user } = useWorkspace();
  const [menu, setMenu] = useState(false);
  const pendingNavigation = useRef(null);
  const finishNavigation = useCallback(() => {
    const target = pendingNavigation.current;
    pendingNavigation.current = null;
    if (target) go(target);
  }, []);
  if (!user) return <SafeAreaView style={s.shell}><KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}><Account /></ScrollView>
  </KeyboardAvoidingView></SafeAreaView>;
  return <SafeAreaView edges={['bottom', 'left', 'right']} style={s.shell}>
    <Header title={title} onMenu={() => setMenu(true)} onNotifications={() => go('Notifications')}
      onProfile={() => go('Account')} onMembers={onMembers || (() => go('Team'))}
      onSearch={() => go('Search')} onNew={() => edit('items')} members={data.members}
      unread={data.notifications.some(n => !n.read)} />
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {scroll ? <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
        {children}
      </ScrollView> : <View style={s.flex}>{children}</View>}
    </KeyboardAvoidingView>
    <Drawer user={user} open={menu} active={title} name={data.settings.name} onClose={() => setMenu(false)} onClosed={finishNavigation}
      onNavigate={name => { pendingNavigation.current = name !== title ? name : null; setMenu(false); }} />
  </SafeAreaView>;
}
