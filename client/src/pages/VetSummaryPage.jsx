import { createMemo, For, Show } from "solid-js";
import { formatShortDate, getToday } from "../../../shared/dates.js";
import { Icon } from "../components/Icon.jsx";
import { PageHeader } from "../components/PageHeader.jsx";
import { buildVetSummary, convertSummaryToText } from "../lib/vetSummary.js";
import { gateway } from "../state/gateway.js";
import { showToast } from "../state/toast.js";

export function VetSummaryPage(props) {
  const blocks = createMemo(() => buildVetSummary(props.pet));
  async function copySummary() {
    try {
      await navigator.clipboard.writeText(convertSummaryToText(props.pet, blocks()));
      showToast("Resumen copiado. Pégalo en WhatsApp o en un correo.");
    } catch {
      showToast("No se pudo copiar. Selecciona el texto a mano.", "alert");
    }
  }
  return (
    <main class="page page-top page-narrow vet-summary">
      <PageHeader pet={props.pet} title={`Ficha de ${props.pet.name}`} />
      <div class="button-row no-print">
        <button type="button" class="button button-main" onClick={copySummary}><Icon name="copy" size={20} />Copiar para enviar</button>
        <Show when={gateway.features.printing}><button type="button" class="button button-quiet" onClick={() => window.print()}><Icon name="print" size={20} />Imprimir o PDF</button></Show>
      </div>
      <p class="vet-summary-date">Al {formatShortDate(getToday())}. Datos anotados por la familia.</p>
      <For each={blocks()}>
        {(block) => <section classList={{ "is-important": block.isImportant }}><h2>{block.title}</h2><ul><For each={block.lines}>{(line) => <li>{line}</li>}</For></ul></section>}
      </For>
    </main>
  );
}
