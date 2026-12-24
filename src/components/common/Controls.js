import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { colors } from '../../styles/theme';
import { ui as s } from '../../styles/ui';
import NeoBox from './NeoBox';

export function Button({ children, onPress, color = colors.gold, disabled = false, accessibilityLabel = undefined }) {
  return <NeoBox offset={2} borderWidth={2} radius={11} backgroundColor={disabled ? colors.line : color}
    disabled={disabled} onPress={onPress} accessibilityLabel={accessibilityLabel} contentStyle={s.button}>
    <Text style={s.label}>{children}</Text>
  </NeoBox>;
}

export function Field({ label, value, onChange, multiline = false, ...props }) {
  return <View style={s.tight}>
    {!!label && <Text style={s.label}>{label}</Text>}
    <TextInput style={[s.input, multiline && s.multiline]} value={value ?? ''} onChangeText={onChange}
      accessibilityLabel={label || props.placeholder} multiline={multiline} placeholderTextColor={colors.muted} {...props} />
  </View>;
}

// Use strings for simple options and [id, display name] for linked records.
export function Choices({ label = '', options, value, onChange, disabled = false }) {
  return <View style={s.tight}>
    {!!label && <Text style={s.label}>{label}</Text>}
    <View style={s.wrap}>{options.map(option => {
      const [key, name] = Array.isArray(option) ? option : [option, option];
      return <Pressable key={key} disabled={disabled} accessibilityRole="button" accessibilityState={{ selected: value === key, disabled }}
        style={({ pressed }) => [s.chip, key === value && s.selected, pressed && s.pressed]} onPress={() => onChange(key)}>
        <Text style={s.label}>{name}</Text>
      </Pressable>;
    })}</View>
  </View>;
}

export function Toggle({ label, value, onChange }) {
  return <View style={s.between}>
    <Text style={[s.label, s.flex]}>{label}</Text>
    <Switch accessibilityRole="switch" accessibilityState={{ checked: !!value }} accessibilityLabel={label} value={!!value} onValueChange={onChange} trackColor={{ true: colors.mint }} />
  </View>;
}

export function Progress({ value, color = 'mint' }) {
  return <View style={s.tight}>
    <Text style={s.label}>{value}% complete</Text>
    <View style={s.track}><View style={[s.fill, { width: `${value}%`, backgroundColor: colors[color] || colors.mint }]} /></View>
  </View>;
}

export function Tile({ title, note = '', onPress = undefined, children = null }) {
  return <Pressable accessibilityRole={onPress ? 'button' : undefined} accessible={!!onPress}
    disabled={!onPress} onPress={onPress} style={({ pressed }) => [s.tile, pressed && s.pressed]}>
    <Text style={s.label}>{title}</Text>
    {!!note && <Text style={s.muted}>{note}</Text>}
    {children}
  </Pressable>;
}
