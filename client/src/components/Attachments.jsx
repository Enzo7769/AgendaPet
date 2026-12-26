import { For, Show } from "solid-js";
import { createFileUrl } from "../lib/fileUrl.js";
import { Icon } from "./Icon.jsx";
import { StoredImage } from "./StoredImage.jsx";

export function AttachmentPreview(props) {
  return (
    <Show when={props.file.contentType.startsWith("image/")} fallback={<span class="attachment-document"><Icon name="file" /><span>{props.file.name}</span></span>}>
      <StoredImage fileId={props.file.id} alt={props.file.name} isLazy />
    </Show>
  );
}

function AttachmentLink(props) {
  const fileUrl = createFileUrl(() => props.file.id);
  return <a href={fileUrl()} target="_blank" rel="noopener" aria-label={`Abrir ${props.file.name}`}><AttachmentPreview file={props.file} /></a>;
}

export function Attachments(props) {
  return (
    <Show when={props.files?.length}>
      <ul class="attachments">
        <For each={props.files}>
          {(file) => <li><AttachmentLink file={file} /></li>}
        </For>
      </ul>
    </Show>
  );
}
