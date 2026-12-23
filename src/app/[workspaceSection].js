import { Redirect, useLocalSearchParams } from 'expo-router';
import Screen from '../components/layout/Screen';
import { sections, slug } from '../navigation/navigation';
import Team from '../screens/management/Team';
import Board from '../screens/work/Board';
import { Projects, WorkList } from '../screens/work/Work';
import { Analytics, Calendar, Pages, Plan } from '../screens/planning/Planning';
import { Notifications } from '../screens/management/Operations';
import { Account } from '../screens/management/Settings';

// Each drawer destination has its own URL and stack entry. Related screens share a renderer.
const screens = {
  Projects, 'Work items': WorkList, Search: WorkList, Board, Cycles: Plan, Modules: Plan,
  Calendar, Milestones: Plan, Initiatives: Plan, Pages, Analytics, Team, Notifications, Account,
};

export default function Section() {
  const { workspaceSection } = useLocalSearchParams();
  const title = [...sections, 'Search'].find(label => slug(label) === workspaceSection);
  const Content = screens[title];
  if (!Content) return <Redirect href="/" />;
  return <Screen title={title} scroll={Content !== WorkList && Content !== Board} key={title}>
    <Content title={title} search={title === 'Search'} />
  </Screen>;
}
