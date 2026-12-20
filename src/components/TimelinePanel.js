import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G, Text as SvgText } from 'react-native-svg';
import Panel from './Panel';
import { colors, fonts } from '../theme';

const labels = [
  [12, 204, 'Kickoff'], [145, 143, 'Design system'], [286, 204, 'API ready'], [450, 112, 'Beta build'],
  [612, 171, 'Launch'], [265, 25, 'Mobile UI'], [528, 14, 'QA passed'], [432, 226, 'Next sprint'],
];

// [cx, cy, r, fill]
const nodes = [
  [34, 177, 9, colors.gold], [177, 116, 10, colors.mint], [320, 177, 9, colors.mint], [475, 87, 10, colors.purple],
  [630, 145, 9, colors.gold], [730, 58, 11, colors.green], [284, 45, 8, colors.purple], [390, 75, 7, colors.purple],
  [575, 27, 8, colors.coral], [665, 48, 7, colors.coral], [430, 211, 7, colors.gold], [548, 174, 7, colors.gold],
];

const marks = [[34, 180, '✓'], [177, 119, '✓'], [320, 180, '✓'], [475, 90, '3'], [630, 148, '4'], [730, 61, '★']];

const legend = [
  ['Completed milestone', colors.mint], ['In progress', colors.purple], ['Upcoming', colors.gold], ['Review', colors.coral],
];

export default function TimelinePanel({ onExplore }) {
  return (
    <Panel title="Guild journey 🌱" subtitle="Milestones branching across your campaigns"
      actionLabel="Explore roadmap →" onAction={onExplore}>
      <View style={styles.wrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ paddingBottom: 4 }}>
          <Svg width={660} height={(660 * 230) / 760} viewBox="0 0 760 230">
            <Path d="M34 177 C105 177 105 116 177 116 S251 177 320 177 S405 87 475 87 S567 145 630 145 S690 58 730 58" fill="none" stroke="#42bfa0" strokeWidth={5} strokeLinecap="round" />
            <Path d="M177 116 C225 116 224 45 284 45 S350 75 390 75" fill="none" stroke={colors.purple} strokeWidth={4} strokeLinecap="round" />
            <Path d="M320 177 C370 177 370 211 430 211 S500 174 548 174" fill="none" stroke={colors.gold} strokeWidth={4} strokeLinecap="round" strokeDasharray="7 7" />
            <Path d="M475 87 C510 87 526 27 575 27 S640 48 665 48" fill="none" stroke={colors.coral} strokeWidth={4} strokeLinecap="round" />

            <G>
              {labels.map(([x, y, t]) => (
                <SvgText key={t} x={x} y={y} fill={colors.ink} fontFamily={fonts.semi} fontSize={11}>{t}</SvgText>
              ))}
            </G>

            {/* soft glow on the final node (SVG filters aren't reliable in RN) */}
            <Circle cx={730} cy={58} r={17} fill={colors.green} opacity={0.25} />
            <G stroke={colors.ink} strokeWidth={3}>
              {nodes.map(([cx, cy, r, fill]) => (
                <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={fill} />
              ))}
            </G>
            <G fill="#fff">
              {marks.map(([x, y, t]) => (
                <SvgText key={`${x}-${y}`} x={x} y={y} fontSize={9} fontFamily={fonts.bold} textAnchor="middle">{t}</SvgText>
              ))}
            </G>
          </Svg>
        </ScrollView>

        <View style={styles.legend}>
          {legend.map(([label, c]) => (
            <View key={label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: c }]} />
              <Text style={styles.legendText}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 8, borderWidth: 1.5, borderColor: '#e7dfd1', borderRadius: 13, backgroundColor: '#fffaf0' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, columnGap: 12, marginTop: 5 },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 7, height: 7, borderRadius: 4, borderWidth: 1, borderColor: colors.ink, marginRight: 4 },
  legendText: { fontFamily: fonts.semi, fontSize: 10, color: colors.muted },
});
