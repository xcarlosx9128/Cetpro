import PizZip from "pizzip";

export type DocxImage = {
  data: Buffer;
  extension: "jpeg" | "png" | "webp";
  contentType: "image/jpeg" | "image/png" | "image/webp";
  width: number;
  height: number;
};

function pngDimensions(data: Buffer) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (data.length < 24 || !data.subarray(0, 8).equals(signature) || data.toString("ascii", 12, 16) !== "IHDR") {
    return null;
  }

  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  return width > 0 && height > 0 ? { width, height } : null;
}

const JPEG_START_OF_FRAME_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf
]);

function jpegDimensions(data: Buffer) {
  if (data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8) return null;
  let offset = 2;

  while (offset + 3 < data.length) {
    if (data[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    while (offset < data.length && data[offset] === 0xff) offset += 1;
    if (offset >= data.length) break;
    const marker = data[offset];
    offset += 1;

    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 1 >= data.length) break;

    const segmentLength = data.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > data.length) break;
    if (JPEG_START_OF_FRAME_MARKERS.has(marker) && segmentLength >= 7) {
      const height = data.readUInt16BE(offset + 3);
      const width = data.readUInt16BE(offset + 5);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    offset += segmentLength;
  }

  return null;
}

function readUInt24LE(data: Buffer, offset: number) {
  return data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16);
}

function webpDimensions(data: Buffer) {
  if (
    data.length < 30 ||
    data.toString("ascii", 0, 4) !== "RIFF" ||
    data.toString("ascii", 8, 12) !== "WEBP"
  ) {
    return null;
  }

  const chunk = data.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    return {
      width: readUInt24LE(data, 24) + 1,
      height: readUInt24LE(data, 27) + 1
    };
  }
  if (chunk === "VP8 " && data.length >= 30 && data[23] === 0x9d && data[24] === 0x01 && data[25] === 0x2a) {
    return {
      width: data.readUInt16LE(26) & 0x3fff,
      height: data.readUInt16LE(28) & 0x3fff
    };
  }
  if (chunk === "VP8L" && data.length >= 25 && data[20] === 0x2f) {
    const b0 = data[21];
    const b1 = data[22];
    const b2 = data[23];
    const b3 = data[24];
    return {
      width: 1 + b0 + ((b1 & 0x3f) << 8),
      height: 1 + ((b1 & 0xc0) >> 6) + (b2 << 2) + ((b3 & 0x0f) << 10)
    };
  }

  return null;
}

export function inspectDocxImage(data: Buffer): DocxImage | null {
  const png = pngDimensions(data);
  if (png) return { data, extension: "png", contentType: "image/png", ...png };

  const jpeg = jpegDimensions(data);
  if (jpeg) return { data, extension: "jpeg", contentType: "image/jpeg", ...jpeg };

  const webp = webpDimensions(data);
  if (webp && webp.width > 0 && webp.height > 0) {
    return { data, extension: "webp", contentType: "image/webp", ...webp };
  }

  return null;
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function unescapeXml(value: string) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

type TextRun = {
  matchStart: number;
  matchEnd: number;
  contentStart: number;
  contentEnd: number;
  text: string;
  flatStart: number;
  flatEnd: number;
};

function textRuns(xml: string) {
  const runs: TextRun[] = [];
  const pattern = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
  let match: RegExpExecArray | null;
  let flatPosition = 0;

  while ((match = pattern.exec(xml))) {
    const raw = match[1] ?? "";
    const text = unescapeXml(raw);
    const contentStart = match.index + match[0].indexOf(">") + 1;
    const contentEnd = contentStart + raw.length;
    runs.push({
      matchStart: match.index,
      matchEnd: match.index + match[0].length,
      contentStart,
      contentEnd,
      text,
      flatStart: flatPosition,
      flatEnd: flatPosition + text.length
    });
    flatPosition += text.length;
  }

  return runs;
}

function replaceVisibleTextAt(xml: string, search: string, replacement: string, startAt = 0) {
  if (!search) return { xml, nextIndex: startAt, found: false };
  const runs = textRuns(xml);
  const flat = runs.map((run) => run.text).join("");
  const start = flat.indexOf(search, startAt);
  if (start < 0) return { xml, nextIndex: startAt, found: false };

  const end = start + search.length;
  const touched = runs.filter((run) => run.flatEnd > start && run.flatStart < end);
  if (!touched.length) return { xml, nextIndex: startAt, found: false };

  const first = touched[0];
  const last = touched[touched.length - 1];
  const prefix = first.text.slice(0, Math.max(0, start - first.flatStart));
  const suffix = last.text.slice(Math.max(0, end - last.flatStart));
  const replacements = new Map<TextRun, string>();
  replacements.set(first, `${prefix}${replacement}${suffix}`);
  for (const run of touched.slice(1)) replacements.set(run, "");

  let nextXml = "";
  let cursor = 0;
  for (const run of runs) {
    nextXml += xml.slice(cursor, run.contentStart);
    nextXml += replacements.has(run) ? escapeXml(replacements.get(run) ?? "") : xml.slice(run.contentStart, run.contentEnd);
    cursor = run.contentEnd;
  }
  nextXml += xml.slice(cursor);
  return { xml: nextXml, nextIndex: start + replacement.length, found: true };
}

export function replaceVisibleText(xml: string, search: string, replacement: string) {
  let nextXml = xml;
  let cursor = 0;

  while (true) {
    const result = replaceVisibleTextAt(nextXml, search, replacement, cursor);
    if (!result.found) return nextXml;
    nextXml = result.xml;
    cursor = result.nextIndex;
  }
}

export function replaceVisibleTextSequence(
  xml: string,
  marker: string,
  replacements: Array<{ search: string; replacement: string }>
) {
  let nextXml = xml;
  let flat = textRuns(nextXml).map((run) => run.text).join("");
  let cursor = flat.indexOf(marker);
  if (cursor < 0) return nextXml;
  cursor += marker.length;

  for (const item of replacements) {
    const result = replaceVisibleTextAt(nextXml, item.search, item.replacement, cursor);
    nextXml = result.xml;
    if (result.found) cursor = result.nextIndex;
    flat = textRuns(nextXml).map((run) => run.text).join("");
  }

  return nextXml;
}

export function renderDocxTemplate(
  template: Buffer,
  replacements: Record<string, string>,
  sequences: Array<{ marker: string; replacements: Array<{ search: string; replacement: string }> }> = []
) {
  const zip = new PizZip(template);
  const document = zip.file("word/document.xml");
  if (!document) throw new Error("La plantilla no contiene word/document.xml.");

  let xml = document.asText();
  for (const [search, replacement] of Object.entries(replacements)) {
    xml = replaceVisibleText(xml, search, replacement);
  }
  for (const sequence of sequences) {
    xml = replaceVisibleTextSequence(xml, sequence.marker, sequence.replacements);
  }

  zip.file("word/document.xml", xml);
  return zip.generate({ type: "nodebuffer", compression: "DEFLATE" });
}

export function replaceDocxDrawingText(buffer: Buffer, drawingName: string, value: string) {
  const zip = new PizZip(buffer);
  const document = zip.file("word/document.xml");
  if (!document) throw new Error("El documento no contiene word/document.xml.");
  const displayValue = escapeXml(value);
  const xml = document.asText().replace(
    /<mc:AlternateContent>[\s\S]*?<\/mc:AlternateContent>/g,
    (drawing) => {
      if (!drawing.includes(`name="${drawingName}"`)) return drawing;
      return drawing.replace(/<w:txbxContent>[\s\S]*?<\/w:txbxContent>/g, (textBox) => {
        let firstRun = true;
        return textBox.replace(
          /(<w:t(?:\s[^>]*)?>)[\s\S]*?(<\/w:t>)/g,
          (_match, open: string, close: string) => {
            if (!firstRun) return `${open}${close}`;
            firstRun = false;
            return `${open}${displayValue}${close}`;
          }
        );
      });
    }
  );
  zip.file("word/document.xml", xml);
  return zip.generate({ type: "nodebuffer", compression: "DEFLATE" });
}

function sourceRectangle(image: DocxImage, width: number, height: number) {
  const imageRatio = image.width / image.height;
  const frameRatio = width / height;

  if (Math.abs(imageRatio - frameRatio) < 0.0001) return "<a:srcRect/>";
  if (imageRatio > frameRatio) {
    const crop = Math.max(0, Math.min(49999, Math.round((1 - frameRatio / imageRatio) * 50000)));
    return `<a:srcRect l="${crop}" r="${crop}"/>`;
  }

  const crop = Math.max(0, Math.min(49999, Math.round((1 - imageRatio / frameRatio) * 50000)));
  return `<a:srcRect t="${crop}" b="${crop}"/>`;
}

function pictureGraphicData(
  relationshipId: string,
  image: DocxImage,
  width: number,
  height: number,
  frameLine: string | null
) {
  const line = frameLine ?? '<a:ln w="12700"><a:solidFill><a:srgbClr val="000000"/></a:solidFill></a:ln>';
  return [
    '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">',
    '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">',
    '<pic:nvPicPr><pic:cNvPr id="0" name="Foto del estudiante"/>',
    '<pic:cNvPicPr><a:picLocks noChangeAspect="1"/></pic:cNvPicPr></pic:nvPicPr>',
    '<pic:blipFill>',
    `<a:blip r:embed="${relationshipId}" cstate="print"/>`,
    sourceRectangle(image, width, height),
    '<a:stretch><a:fillRect/></a:stretch>',
    '</pic:blipFill>',
    '<pic:spPr bwMode="auto">',
    `<a:xfrm><a:off x="0" y="0"/><a:ext cx="${width}" cy="${height}"/></a:xfrm>`,
    '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>',
    '<a:noFill/>',
    line,
    '</pic:spPr>',
    '</pic:pic>',
    '</a:graphicData>'
  ].join("");
}

function nextRelationshipId(relationshipsXml: string) {
  const currentIds = new Set(
    [...relationshipsXml.matchAll(/\bId="([^"]+)"/g)].map((match) => match[1])
  );
  let next = 1;
  while (currentIds.has(`rId${next}`)) next += 1;
  return `rId${next}`;
}

function ensureImageContentType(xml: string, image: DocxImage) {
  const escapedExtension = image.extension.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`<Default\\b[^>]*\\bExtension="${escapedExtension}"`, "i").test(xml)) return xml;
  return xml.replace(
    /<\/Types>/,
    `<Default Extension="${image.extension}" ContentType="${image.contentType}"/></Types>`
  );
}

/**
 * Sustituye un marco o una imagen DrawingML, manteniendo intactos el anclaje,
 * la posición y el tamaño definidos por la plantilla.
 */
export function replaceDocxDrawingWithImage(
  buffer: Buffer,
  drawingName: string,
  image: DocxImage | null
) {
  if (!image) return buffer;

  const zip = new PizZip(buffer);
  const document = zip.file("word/document.xml");
  const relationships = zip.file("word/_rels/document.xml.rels");
  const contentTypes = zip.file("[Content_Types].xml");
  if (!document || !relationships || !contentTypes) return buffer;

  const relationshipXml = relationships.asText();
  const relationshipId = nextRelationshipId(relationshipXml);
  let replaced = false;
  let documentXml = document.asText().replace(
    /<mc:AlternateContent>[\s\S]*?<\/mc:AlternateContent>/g,
    (alternateContent) => {
      if (replaced || !alternateContent.includes(`name="${drawingName}"`)) return alternateContent;

      const drawing = alternateContent.match(/<w:drawing(?:\s[^>]*)?>[\s\S]*?<\/w:drawing>/)?.[0];
      const extent = drawing?.match(/<wp:extent\b[^>]*\bcx="(\d+)"[^>]*\bcy="(\d+)"[^>]*\/>/);
      const graphicData = drawing?.match(/<a:graphicData\b[^>]*>[\s\S]*?<\/a:graphicData>/)?.[0];
      if (!drawing || !extent || !graphicData) return alternateContent;

      const width = Number(extent[1]);
      const height = Number(extent[2]);
      if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) {
        return alternateContent;
      }

      const frameLine = graphicData.match(/<a:ln\b[^>]*>[\s\S]*?<\/a:ln>|<a:ln\b[^>]*\/>/)?.[0] ?? null;
      replaced = true;
      return drawing.replace(
        graphicData,
        pictureGraphicData(relationshipId, image, width, height, frameLine)
      );
    }
  );

  // Las imágenes que ya existen en la plantilla (por ejemplo, el logo del
  // CETPRO) no están envueltas en AlternateContent. En ese caso basta con
  // apuntar el blip del dibujo a una nueva relación de imagen.
  if (!replaced) {
    documentXml = documentXml.replace(
      /<w:drawing(?:\s[^>]*)?>[\s\S]*?<\/w:drawing>/g,
      (drawing) => {
        if (replaced || !drawing.includes(`name="${drawingName}"`)) return drawing;
        const blipPattern = /(<a:blip\b[^>]*\br:embed=")[^"]+("[^>]*>)/;
        if (!blipPattern.test(drawing)) return drawing;
        replaced = true;
        return drawing.replace(blipPattern, `$1${relationshipId}$2`);
      }
    );
  }

  if (!replaced) return buffer;

  let mediaIndex = 1;
  let mediaName = `embedded-image-${mediaIndex}.${image.extension}`;
  while (zip.file(`word/media/${mediaName}`)) {
    mediaIndex += 1;
    mediaName = `embedded-image-${mediaIndex}.${image.extension}`;
  }

  const nextRelationshipXml = relationshipXml.replace(
    /<\/Relationships>/,
    `<Relationship Id="${relationshipId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${mediaName}"/></Relationships>`
  );
  const nextContentTypesXml = ensureImageContentType(contentTypes.asText(), image);

  zip.file("word/document.xml", documentXml);
  zip.file("word/_rels/document.xml.rels", nextRelationshipXml);
  zip.file("[Content_Types].xml", nextContentTypesXml);
  zip.file(`word/media/${mediaName}`, image.data);
  return zip.generate({ type: "nodebuffer", compression: "DEFLATE" });
}
