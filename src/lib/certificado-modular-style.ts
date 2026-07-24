import PizZip from "pizzip";

type ModernStyleInput = {
  estudiante: string;
  numeroDocumento: string;
  nombrePrograma: string;
  nombreModulo: string;
};

const COLORS = {
  navy: "173F5F",
  teal: "0F766E",
  gold: "C99A3D",
  pale: "F2F7F8",
  grid: "B9CDD3",
  muted: "526674",
  white: "FFFFFF"
};

function styleRunProperties(properties: string, color: string, size?: number, bold = false) {
  let next = properties.replace(/<w:color\b[^>]*\/>/g, "");
  if (size) {
    next = next
      .replace(/<w:sz\b[^>]*\/>/g, "")
      .replace(/<w:szCs\b[^>]*\/>/g, "");
  }
  if (bold && !/<w:b(?:\s[^>]*)?\/>/.test(next)) next += "<w:b/><w:bCs/>";
  next += `<w:color w:val="${color}"/>`;
  if (size) next += `<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`;
  return next;
}

function styleRuns(xml: string, color: string, size?: number, bold = false) {
  return xml.replace(/<w:rPr>([\s\S]*?)<\/w:rPr>/g, (_match, properties: string) => (
    `<w:rPr>${styleRunProperties(properties, color, size, bold)}</w:rPr>`
  ));
}

function styleParagraphsContaining(
  xml: string,
  text: string,
  options: { color: string; size?: number; bold?: boolean; titleAccent?: boolean }
) {
  if (!text) return xml;
  return xml.replace(/<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g, (paragraph) => {
    if (!paragraph.includes(text)) return paragraph;
    let next = styleRuns(paragraph, options.color, options.size, options.bold);
    if (options.titleAccent) {
      next = next.replace(
        /<w:pPr>/,
        `<w:pPr><w:pBdr><w:bottom w:val="single" w:sz="20" w:space="6" w:color="${COLORS.gold}"/></w:pBdr><w:spacing w:before="40" w:after="80"/>`
      );
    }
    return next;
  });
}

function styleDrawingByName(
  xml: string,
  name: string,
  options: {
    color: string;
    size: number;
    bold?: boolean;
    width?: number;
    height?: number;
    verticalOffset?: number;
  }
) {
  return xml.replace(/<mc:AlternateContent>[\s\S]*?<\/mc:AlternateContent>/g, (drawing) => {
    if (!drawing.includes(`name="${name}"`)) return drawing;
    let next = styleRuns(drawing, options.color, options.size, options.bold);
    if (options.width && options.height) {
      next = next
        .replace(/<wp:extent cx="\d+" cy="\d+"\/>/, `<wp:extent cx="${options.width}" cy="${options.height}"/>`)
        .replace(/<a:ext cx="\d+" cy="\d+"\/>/g, `<a:ext cx="${options.width}" cy="${options.height}"/>`);
    }
    if (options.verticalOffset) {
      let offsetIndex = 0;
      next = next.replace(/<wp:posOffset>(-?\d+)<\/wp:posOffset>/g, (match, value: string) => {
        offsetIndex += 1;
        return offsetIndex === 2
          ? `<wp:posOffset>${Number(value) + options.verticalOffset!}</wp:posOffset>`
          : match;
      });
    }
    return next;
  });
}

function shadeCells(row: string, fill: string) {
  return row.replace(/<w:tcPr>([\s\S]*?)<\/w:tcPr>/g, (_match, properties: string) => {
    const next = properties.replace(/<w:shd\b[^>]*\/>/g, "");
    return `<w:tcPr>${next}<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/></w:tcPr>`;
  });
}

function styleLastCell(row: string) {
  const cells = [...row.matchAll(/<w:tc(?:\s[^>]*)?>[\s\S]*?<\/w:tc>/g)];
  const last = cells.at(-1);
  if (!last || last.index === undefined) return row;
  const styled = styleRuns(last[0], COLORS.teal, undefined, true);
  return `${row.slice(0, last.index)}${styled}${row.slice(last.index + last[0].length)}`;
}

function modernizeTable(table: string) {
  let next = table.replace(/<w:tblPr>([\s\S]*?)<\/w:tblPr>/, (_match, properties: string) => {
    const clean = properties.replace(/<w:tblBorders>[\s\S]*?<\/w:tblBorders>/g, "");
    const borders = [
      `<w:tblBorders>`,
      `<w:top w:val="single" w:sz="10" w:space="0" w:color="${COLORS.navy}"/>`,
      `<w:left w:val="single" w:sz="10" w:space="0" w:color="${COLORS.navy}"/>`,
      `<w:bottom w:val="single" w:sz="10" w:space="0" w:color="${COLORS.navy}"/>`,
      `<w:right w:val="single" w:sz="10" w:space="0" w:color="${COLORS.navy}"/>`,
      `<w:insideH w:val="single" w:sz="4" w:space="0" w:color="${COLORS.grid}"/>`,
      `<w:insideV w:val="single" w:sz="4" w:space="0" w:color="${COLORS.grid}"/>`,
      `</w:tblBorders>`
    ].join("");
    return `<w:tblPr>${clean}${borders}</w:tblPr>`;
  });

  let rowIndex = 0;
  next = next.replace(/<w:tr(?:\s[^>]*)?>[\s\S]*?<\/w:tr>/g, (row) => {
    if (rowIndex === 0) {
      rowIndex += 1;
      return styleRuns(shadeCells(row, COLORS.navy), COLORS.white, 18, true);
    }
    const currentIndex = rowIndex;
    rowIndex += 1;
    const striped = currentIndex % 2 === 0 ? shadeCells(row, COLORS.pale) : row;
    return styleLastCell(striped);
  });
  return next;
}

function modernizeDocumentXml(xml: string, input: ModernStyleInput) {
  let next = xml.replace(
    /<w:rFonts\b[^>]*\/>/g,
    `<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/>`
  );

  next = styleParagraphsContaining(next, "CENTRO DE EDUCACIÓN TÉCNICO-PRODUCTIVA", {
    color: COLORS.navy,
    size: 24,
    bold: true
  });
  next = styleParagraphsContaining(next, "CERTIFICADO MODULAR", {
    color: COLORS.navy,
    size: 38,
    bold: true,
    titleAccent: true
  });
  next = styleParagraphsContaining(next, input.estudiante.toUpperCase(), {
    color: COLORS.teal,
    size: 32,
    bold: true
  });
  next = styleParagraphsContaining(next, input.nombrePrograma.toUpperCase(), {
    color: COLORS.navy,
    size: 20,
    bold: true
  });
  next = styleParagraphsContaining(next, input.nombreModulo.toUpperCase(), {
    color: COLORS.teal,
    size: 20,
    bold: true
  });
  next = styleParagraphsContaining(next, "Código de Registro Institucional", {
    color: COLORS.muted,
    size: 17,
    bold: true
  });
  next = styleParagraphsContaining(next, input.numeroDocumento, {
    color: COLORS.navy,
    bold: true
  });
  next = styleDrawingByName(next, "Cuadro de texto 21", {
    color: COLORS.muted,
    size: 14,
    bold: true
  });
  next = styleDrawingByName(next, "Cuadro de texto 19", {
    color: COLORS.navy,
    size: 18,
    bold: true,
    width: 3657600,
    height: 457200
  });
  next = styleDrawingByName(next, "Cuadro de texto 7", {
    color: COLORS.teal,
    size: 20,
    bold: true
  });
  next = styleDrawingByName(next, "Cuadro de texto 8", {
    color: COLORS.navy,
    size: 20,
    bold: true,
    verticalOffset: 90000
  });

  next = next.replace(/<w:tbl(?:\s[^>]*)?>[\s\S]*?<\/w:tbl>/g, (table) => (
    table.includes("Unidad de Competencia") ? modernizeTable(table) : table
  ));

  const pageBorders = [
    `<w:pgBorders w:offsetFrom="page">`,
    `<w:top w:val="single" w:sz="18" w:space="18" w:color="${COLORS.navy}"/>`,
    `<w:left w:val="single" w:sz="18" w:space="18" w:color="${COLORS.navy}"/>`,
    `<w:bottom w:val="single" w:sz="18" w:space="18" w:color="${COLORS.teal}"/>`,
    `<w:right w:val="single" w:sz="18" w:space="18" w:color="${COLORS.navy}"/>`,
    `</w:pgBorders>`
  ].join("");
  next = next.replace(/<w:pgBorders[\s\S]*?<\/w:pgBorders>/g, "");
  next = next.replace(/(<w:pgMar\b[^>]*\/>)/g, `$1${pageBorders}`);
  return next;
}

export function applyModernCertificateStyle(buffer: Buffer, input: ModernStyleInput) {
  const zip = new PizZip(buffer);
  const document = zip.file("word/document.xml");
  if (!document) throw new Error("El certificado no contiene word/document.xml.");
  zip.file("word/document.xml", modernizeDocumentXml(document.asText(), input));

  return zip.generate({ type: "nodebuffer", compression: "DEFLATE" });
}
