import { createSignal, For, Show } from "solid-js";
import { prepareFile } from "../lib/files.js";
import { gateway } from "../state/gateway.js";
import { AttachmentPreview } from "./Attachments.jsx";
import { DogFace } from "./DogFace.jsx";
import { Icon } from "./Icon.jsx";
import { StoredImage } from "./StoredImage.jsx";

const MAXIMUM_ATTACHMENTS = 6;
const PORTRAIT_SIDE = 800;

function createUploader(onError) {
  const [isUploading, setIsUploading] = createSignal(false);
  async function upload(file, maximumSide) {
    setIsUploading(true);
    onError(null);
    try {
      const { blob, name } = await prepareFile(file, maximumSide);
      return await gateway.uploadFile(blob, name);
    } catch (error) {
      onError(error.message);
      return null;
    } finally {
      setIsUploading(false);
    }
  }
  return { isUploading, upload };
}

export function PhotoField(props) {
  const { isUploading, upload } = createUploader((message) => props.onError(message));
  async function choosePhoto(event) {
    const [file] = event.currentTarget.files;
    event.currentTarget.value = "";
    const savedFile = file && (await upload(file, PORTRAIT_SIDE));
    if (savedFile) props.onChange(savedFile.id);
  }
  return (
    <div class="photo-field">
      <span class={`portrait portrait-large collar-${props.collarColor ?? "azul"}`}>
        <span class="portrait-frame">
          <Show when={props.value} fallback={<DogFace label="Todavía no tiene foto" />}>
            <StoredImage fileId={props.value} alt="Foto elegida" />
          </Show>
        </span>
        <span class="portrait-tag" />
      </span>
      <div class="button-row">
        <label class="button button-quiet file-button">
          <Icon name="camera" size={20} />{isUploading() ? "Subiendo la foto" : props.value ? "Cambiar foto" : "Poner foto"}
          <input id="field-photo" type="file" accept="image/*" onChange={choosePhoto} disabled={isUploading()} />
        </label>
        <Show when={props.value}><button type="button" class="button button-text" onClick={() => props.onChange(null)}>Quitar</button></Show>
      </div>
    </div>
  );
}

export function FilesField(props) {
  const { isUploading, upload } = createUploader((message) => props.onError(message));
  const files = () => props.value ?? [];
  async function chooseFiles(event) {
    const selectedFiles = [...event.currentTarget.files];
    event.currentTarget.value = "";
    const freePlaces = MAXIMUM_ATTACHMENTS - files().length;
    let currentFiles = files();
    for (const file of selectedFiles.slice(0, freePlaces)) {
      const savedFile = await upload(file);
      if (!savedFile) return;
      currentFiles = [...currentFiles, savedFile];
      props.onChange(currentFiles);
    }
    if (selectedFiles.length > freePlaces) props.onError(`Solo caben ${MAXIMUM_ATTACHMENTS} archivos.`);
  }
  return (
    <div class="files-field">
      <Show when={files().length > 0}>
        <ul class="attachments">
          <For each={files()}>
            {(file) => (
              <li>
                <AttachmentPreview file={file} />
                <button type="button" class="attachment-remove" aria-label={`Quitar ${file.name}`} onClick={() => props.onChange(files().filter((item) => item.id !== file.id))}>
                  <Icon name="close" size={18} />
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <Show when={files().length < MAXIMUM_ATTACHMENTS}>
        <label class="button button-quiet file-button">
          <Icon name="attach" size={20} />{isUploading() ? "Subiendo" : "Agregar foto o PDF"}
          <input id={props.id} type="file" accept="image/*,application/pdf" multiple onChange={chooseFiles} disabled={isUploading()} />
        </label>
      </Show>
    </div>
  );
}
