import { Redirect, useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../workspace/Workspace';
import Screen from '../components/layout/Screen';
import { sections, slug } from '../navigation/navigation';
import Team from '../screens/management/Team';
import Board from '../screens/work/Board';
import { Projects, WorkList } from '../screens/work/Work';
import { Analytics, Calendar, Pages, Plan } from '../screens/planning/Planning';
import { Notifications } from '../screens/management/Operations';
import { Account } from '../screens/management/Settings';

// The workspaceSection query parameter selects the drawer destination.
const screens = {
  Projects, 'Work items': WorkList, Search: WorkList, Board, Cycles: Plan, Modules: Plan,
  Calendar, Milestones: Plan, Initiatives: Plan, Pages, Analytics, Team, Notifications, Account,
};

export default function WorkspaceSection() {
  const { workspaceSection } = useLocalSearchParams();
  const title = [...sections, 'Search'].find(label => slug(label) === workspaceSection);
  const Content = screens[title];
  const { data } = useWorkspace();
  const largeTeam = Content === Team && data.members.length > 12;
  if (!Content) return <Redirect href="/" />;
  return <Screen title={title} refreshable={title !== 'Account'} scroll={!largeTeam && ![Pages, Projects, WorkList, Board, Notifications].includes(Content)} key={title}>
    <Content windowMembers={largeTeam} title={title} search={title === 'Search'} />
  </Screen>;
}
