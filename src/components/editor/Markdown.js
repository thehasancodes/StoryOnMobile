import { Alert, Linking, Text, View } from 'react-native';
import { inlineMarkdown, markdownBlocks } from '../../utils/markdown';
import { ui as s } from '../../styles/ui';
import { fonts } from '../../styles/theme';

export default function Markdown({ text = '' }) {
  return <View style={s.space}>{markdownBlocks(text).map((block, index) => {
    return <Text key={index} selectable style={[block.heading ? s.heading : s.body, block.code && { fontFamily: 'monospace' }]}>
      {block.code ? block.text : inlineMarkdown(block.text).map((part, i) => <Text key={i}
        accessibilityRole={part.type === 'link' ? 'link' : undefined}
        onPress={part.url ? () => Linking.openURL(part.url).catch(() => Alert.alert('Could not open link')) : undefined}
        style={part.type === 'bold' ? { fontFamily: fonts.bold } : part.type === 'italic' ? { fontStyle: 'italic' } :
          part.type === 'code' ? { fontFamily: 'monospace' } : part.type === 'link' ? { textDecorationLine: 'underline' } : undefined}>{part.text}</Text>)}
    </Text>;
  })}</View>;
}
