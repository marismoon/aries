import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type RefObject,
} from "react"

import { defaultTableExportLabels, useUiLabels } from "../../lib/ui-labels"
import { AppIcon, SolarDownload } from "../icons"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog"
import {
  Combobox,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "../ui/combobox"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select"
import { Table } from "../ui/table"
import {
  readTableExport,
  serializeTableExport,
  type TableExportData,
} from "./table-export-data"

export function TableExportButton({
  tableRef,
  name,
  disabled,
}: {
  tableRef: RefObject<HTMLTableElement | null>
  name?: string
  disabled?: boolean
}) {
  const labels = useUiLabels().tableExport ?? defaultTableExportLabels
  const id = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [data, setData] = useState<TableExportData | null>(null)
  const [filename, setFilename] = useState("")
  const [format, setFormat] = useState<"csv" | "tsv">("csv")
  const [header, setHeader] = useState(true)
  const [selected, setSelected] = useState<number[]>([])

  function openChange(open: boolean) {
    if (!open || !tableRef.current) {
      setColumnsOpen(false)
      setData(null)
      return
    }
    const snapshot = readTableExport(tableRef.current)
    setFilename(
      name || tableRef.current.caption?.textContent?.trim() || labels.title
    )
    setSelected(snapshot.columns.map(({ index }) => index))
    setData(snapshot)
  }

  function download() {
    if (!data) return
    const columns = data.columns.filter(({ index }) => selected.includes(index))
    const text = serializeTableExport(data, columns, header, format)
    const type = format === "csv" ? "text/csv" : "text/tab-separated-values"
    const url = URL.createObjectURL(
      new Blob([text], { type: type + ";charset=utf-8" })
    )
    const link = document.createElement("a")
    link.href = url
    link.download = filename.trim().replace(/[/\\:*?"<>|]/g, "_") + "." + format
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setData(null)
  }

  return (
    <Dialog open={data !== null} onOpenChange={openChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="small"
          disabled={disabled}
          data-slot="table-export"
        >
          <AppIcon icon={SolarDownload} data-icon="inline-start" aria-hidden />
          {labels.trigger}
        </Button>
      </DialogTrigger>
      {data && (
        <DialogContent
          ref={dialogRef}
          className="block overflow-visible p-0"
          onEscapeKeyDown={(event) => {
            if (columnsOpen) {
              event.preventDefault()
              setColumnsOpen(false)
            }
          }}
        >
          <div className="grid max-h-[inherit] gap-5 overflow-y-auto overscroll-contain p-6">
            <DialogHeader>
              <DialogTitle>{labels.title}</DialogTitle>
              <DialogDescription>
                {labels.pageRows(data.rows.length)}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor={id + "-name"}>{labels.filename}</Label>
              <Input
                id={id + "-name"}
                value={filename}
                onChange={(event) => setFilename(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={id + "-format"}>{labels.format}</Label>
              <Select
                value={format}
                onValueChange={(value) =>
                  setFormat(value === "tsv" ? "tsv" : "csv")
                }
              >
                <SelectTrigger id={id + "-format"} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="tsv">TSV</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor={id + "-columns"}>{labels.columns}</Label>
              <Combobox
                multiple
                open={columnsOpen}
                onOpenChange={setColumnsOpen}
                items={data.columns.map(({ index }) => index)}
                value={selected}
                onValueChange={setSelected}
                itemToStringLabel={(index) =>
                  data.columns.find((column) => column.index === index)
                    ?.label ?? ""
                }
              >
                <ComboboxTrigger
                  id={id + "-columns"}
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-between font-normal"
                    />
                  }
                >
                  {labels.selectedColumns(selected.length, data.columns.length)}
                </ComboboxTrigger>
                <ComboboxContent portalContainer={dialogRef}>
                  <ComboboxList>
                    {data.columns.map(({ index, label }) => (
                      <ComboboxItem key={index} value={index}>
                        {label}
                      </ComboboxItem>
                    ))}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>
            <Label className="min-h-8 pointer-coarse:min-h-10">
              <Checkbox
                checked={header}
                onCheckedChange={(checked) => setHeader(checked === true)}
              />
              {labels.header}
            </Label>
            <DialogFooter>
              <Button
                type="button"
                onClick={download}
                disabled={
                  !filename.trim() || !selected.length || !data.rows.length
                }
              >
                {labels.download}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}

/** Adds the same export control to a plain shadcn table in a component example. */
export function ExportableTable(
  props: Omit<ComponentProps<typeof Table>, "ref">
) {
  const ref = useRef<HTMLTableElement>(null)
  return (
    <>
      <div className="flex w-full justify-end">
        <TableExportButton tableRef={ref} />
      </div>
      <Table {...props} ref={ref} />
    </>
  )
}
