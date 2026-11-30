type ExportColumn = { index: number; label: string }

export interface TableExportData {
  columns: ExportColumn[]
  rows: string[][]
  footer: string[][]
}

function cellValue(cell: HTMLTableCellElement) {
  const toggle = cell.querySelector('[role="switch"]')
  if (toggle)
    return toggle.getAttribute("aria-checked") === "true" ? "TRUE" : "FALSE"

  const input = cell.querySelector<HTMLInputElement>(
    'input:not([type="hidden"])'
  )
  if (input) return input.value

  const select = cell.querySelector("select")
  if (select) return select.selectedOptions[0]?.text ?? ""

  return cell.innerText.trim()
}

function expandRow(row: HTMLTableRowElement) {
  return Array.from(row.cells).flatMap((cell) => [
    cellValue(cell),
    ...Array<string>(cell.colSpan - 1).fill(""),
  ])
}

/** Read the current page on demand, including edited controls and localized cells. */
export function readTableExport(table: HTMLTableElement): TableExportData {
  const headers = Array.from(table.tHead?.rows ?? []).at(-1)
  const columns = Array.from(headers?.cells ?? []).flatMap((cell) => {
    const label = cell.innerText.trim()
    return label &&
      !cell.matches(
        '[data-column="actions"], [data-column="selection"], [data-export="omit"]'
      )
      ? [{ index: cell.cellIndex, label }]
      : []
  })
  return {
    columns,
    rows: Array.from(table.tBodies).flatMap((body) =>
      Array.from(body.rows, expandRow)
    ),
    footer: Array.from(table.tFoot?.rows ?? [], expandRow),
  }
}

export function serializeTableExport(
  data: TableExportData,
  columns: readonly ExportColumn[],
  includeHeader: boolean,
  format: "csv" | "tsv"
) {
  const delimiter = format === "csv" ? "," : "\t"
  function quote(text: string) {
    // Spreadsheet apps can execute formula-like strings even in a quoted cell.
    const safe =
      /^\s*[=+@-]|^[\t\r\n]/u.test(text) && !/^-\d+(\.\d+)?$/u.test(text)
        ? "'" + text
        : text
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  const lines = [...data.rows, ...data.footer].map((row) =>
    columns.map(({ index }) => row[index] ?? "")
  )
  if (includeHeader) lines.unshift(columns.map(({ label }) => label))
  return (
    "\uFEFF" + lines.map((row) => row.map(quote).join(delimiter)).join("\r\n")
  )
}
