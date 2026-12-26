// Reconoce el tipo real del archivo por sus primeros bytes; el nombre se puede falsificar.
const startsWith = (content, bytes, offset = 0) => bytes.every((byte, index) => content[offset + index] === byte);
const readText = (content, start, end) => content.subarray(start, end).toString("latin1");

const signatures = [
  { contentType: "image/jpeg", matches: (content) => startsWith(content, [0xff, 0xd8, 0xff]) },
  { contentType: "image/png", matches: (content) => startsWith(content, [0x89, 0x50, 0x4e, 0x47]) },
  { contentType: "image/webp", matches: (content) => readText(content, 0, 4) === "RIFF" && readText(content, 8, 12) === "WEBP" },
  { contentType: "application/pdf", matches: (content) => readText(content, 0, 5) === "%PDF-" },
];

export const detectContentType = (content) => signatures.find((signature) => signature.matches(content))?.contentType ?? null;
