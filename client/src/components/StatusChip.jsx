export function StatusChip(props) {
  return <span class={`chip chip-${props.tone}`}>{props.children}</span>;
}
