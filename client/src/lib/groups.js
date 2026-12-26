// Agrupa manteniendo el orden de llegada: [{ name, items }]
export function groupItems(items, getName) {
  const itemsByName = new Map();
  for (const item of items) {
    const name = getName(item);
    itemsByName.set(name, [...(itemsByName.get(name) ?? []), item]);
  }
  return [...itemsByName].map(([name, groupedItems]) => ({ name, items: groupedItems }));
}
