import { Redirect, useLocalSearchParams } from 'expo-router';
import Screen from '../components/Screen';
import { sections, slug } from '../navigation';
import Team from '../screens/Team';
import { Board, Projects, SavedViews, WorkList } from '../screens/Work';
import { Analytics, Calendar, Pages, Plan, Roadmap, TimeTracking } from '../screens/Planning';
import { Audit, Connection, Desk, Integrations, Notifications, Rules, Transfers, Workflows } from '../screens/Operations';
import { Account, Admin, Onboarding, Settings, States } from '../screens/Settings';
import AILab from '../screens/AILab';

// Each drawer destination has its own URL and stack entry. Related screens share a renderer.
const screens = {
  Projects, 'Work items': WorkList, Search: WorkList, Board, Cycles: Plan, Modules: Plan, Releases: Plan,
  Roadmap, Calendar, Milestones: Plan, Initiatives: Plan, Pages, Analytics, 'Time tracking': TimeTracking,
  Team, Notifications, Integrations, 'Integration settings': Connection, 'Imports & exports': Transfers,
  Workflows, Automations: Rules, 'Saved views': SavedViews, 'Audit log': Audit, Onboarding, Account,
  Workspace: Settings, 'Roles & permissions': Rules, 'Custom fields': Rules, 'Recurring work': Rules,
  Publishing: Pages, 'AI lab': AILab, Desk, 'Admin settings': Admin, 'UI states': States, Settings,
};

export default function Section() {
  const { section } = useLocalSearchParams();
  const title = [...sections, 'Search'].find(label => slug(label) === section);
  const Content = screens[title];
  if (!Content) return <Redirect href="/" />;
  return <Screen title={title} scroll={Content !== WorkList} key={title}>
    <Content title={title} search={title === 'Search'} publishing={title === 'Publishing'} />
  </Screen>;
}
