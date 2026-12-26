import { requestCloseSheet } from "../state/sheets.js";
import { Icon } from "./Icon.jsx";

export function SheetHeader(props) {
  return (
    <header class="sheet-header">
      <h2 id="sheet-title">{props.title}</h2>
      <button type="button" class="icon-button" aria-label="Cerrar" onClick={requestCloseSheet}><Icon name="close" /></button>
    </header>
  );
}
