export function applicableFields(fields, type) {
  return fields.filter(field => !field.used || field.used === 'All work items' || field.used.split(',').map(value => value.trim()).includes(type));
}

export function fieldOptions(field, data) {
  if (field.type === 'Release') return data.releases.map(row => [row.id, row.name]);
  return (Array.isArray(field.options) ? field.options : String(field.options || '').split(',')).map(value => String(value).trim()).filter(Boolean);
}

export function validateCustomValues(fields, type, values, data) {
  for (const field of applicableFields(fields, type)) {
    const value = values?.[field.id];
    const empty = value === undefined || value === null || String(value).trim() === '';
    if (field.required && empty) return field.name + ' is required.';
    if (empty) continue;
    if (field.type === 'Number' && !Number.isFinite(Number(value))) return field.name + ' must be a number.';
    const options = fieldOptions(field, data).map(option => Array.isArray(option) ? option[0] : option);
    if (field.type === 'Release' && !options.includes(value)) return 'Choose a valid ' + field.name + '.';
    if (['Release', 'Dropdown'].includes(field.type) && options.length && !options.includes(value)) return 'Choose a valid ' + field.name + '.';
  }
  return '';
}
