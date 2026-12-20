import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from './Header';
import Drawer from './Drawer';
import { ui as s } from '../styles/ui';
import { useWorkspace } from '../Workspace';
import { edit, go } from '../navigation';

// Each stack screen owns its scroll position. Only mount the long menu while open.
export default function Screen({ title, children, scrollRef = undefined, onMembers = undefined, scroll = true }) {
  const { data } = useWorkspace();
  const [menu, setMenu] = useState(false);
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
    {menu && <Drawer open={menu} active={title} name={data.settings.name} onClose={() => setMenu(false)}
      onNavigate={name => { setMenu(false); if (name !== title) go(name); }} />}
  </SafeAreaView>;
}
