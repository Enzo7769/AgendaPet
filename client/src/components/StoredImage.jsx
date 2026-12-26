import { Show } from "solid-js";
import { createFileUrl } from "../lib/fileUrl.js";

export function StoredImage(props) {
  const fileUrl = createFileUrl(() => props.fileId);
  return <Show when={fileUrl()}><img src={fileUrl()} alt={props.alt} loading={props.isLazy ? "lazy" : undefined} /></Show>;
}
