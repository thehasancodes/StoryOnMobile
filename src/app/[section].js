import { Redirect, useLocalSearchParams } from 'expo-router';
import Screen from '../components/Screen';
import { sections, slug } from '../navigation';
import Team from '../screens/Team';
import { Board, Projects, WorkList } from '../screens/Work';
import { Analytics, Calendar, Pages, Plan } from '../screens/Planning';
import { Notifications } from '../screens/Operations';
import { Account } from '../screens/Settings';

// Each drawer destination has its own URL and stack entry. Related screens share a renderer.
const screens = {
  Projects, 'Work items': WorkList, Search: WorkList, Board, Cycles: Plan, Modules: Plan,
  Calendar, Milestones: Plan, Initiatives: Plan, Pages, Analytics, Team, Notifications, Account,
};

export default function Section() {
  const { section } = useLocalSearchParams();
  const title = [...sections, 'Search'].find(label => slug(label) === section);
  const Content = screens[title];
  if (!Content) return <Redirect href="/" />;
  return <Screen title={title} scroll={Content !== WorkList} key={title}>
    <Content title={title} search={title === 'Search'} />
  </Screen>;
}
