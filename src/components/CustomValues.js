import { Text, View } from 'react-native';
import { applicableFields, fieldOptions } from '../workFeatures';
import { Choices, Field } from './Controls';
import { ui as s } from '../styles/ui';

export default function CustomValues({ data, type, values = {}, onChange }) {
  const fields = applicableFields(data.fields, type);
  if (!fields.length) return null;
  return <View style={s.space}>
    <Text style={s.heading}>Custom fields</Text>
    {fields.map(field => {
      const label = field.name + (field.required ? ' *' : '');
      const options = fieldOptions(field, data);
      const change = value => onChange({ ...values, [field.id]: value });
      return ['Dropdown', 'Release'].includes(field.type) && options.length ?
        <Choices key={field.id} label={label} value={values[field.id] ?? ''} options={[['', 'Not set'], ...options]} onChange={change} /> :
        <Field key={field.id} label={label} value={String(values[field.id] ?? '')} onChange={change}
          keyboardType={field.type === 'Number' ? 'decimal-pad' : 'default'} />;
    })}
  </View>;
}
