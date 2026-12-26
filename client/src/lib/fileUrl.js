import { createResource } from "solid-js";
import { gateway } from "../state/gateway.js";

// La dirección puede estar lista de inmediato (servidor, Claude) o tardar un poco (Firebase).
export function createFileUrl(getFileId) {
  const [fileUrl] = createResource(getFileId, (fileId) => gateway.getFileUrl(fileId));
  return () => fileUrl() ?? undefined;
}
