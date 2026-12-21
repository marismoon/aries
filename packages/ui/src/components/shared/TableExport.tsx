import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type RefObject,
} from "react"

import { toast } from "sonner"
import {
  defaultExportFeedback,
  defaultTableExportLabels,
  useUiLabels,
} from "../../lib/ui-labels"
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
  describedBy,
}: {
  tableRef: RefObject<HTMLTableElement | null>
  name?: string
  disabled?: boolean
  describedBy?: string
}) {
  const ui = useUiLabels()
  const labels = ui.tableExport ?? defaultTableExportLabels
  const feedback = ui.exportFeedback ?? defaultExportFeedback
  const id = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [data, setData] = useState<TableExportData | null>(null)
  const [filename, setFilename] = useState("")
  const [format, setFormat] = useState<"csv" | "tsv">("csv")
  const [header, setHeader] = useState(true)
  const [selected, setSelected] = useState<number[]>([])

  const [preparing, setPreparing] = useState(false)
  const [failed, setFailed] = useState(false)
  const reason = !data?.rows.length
    ? feedback.empty
    : !filename.trim()
      ? feedback.missingName
      : !selected.length
        ? feedback.missingColumns
        : null

  function openChange(open: boolean) {
    if (preparing) return
    setFailed(false)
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

  async function download() {
    if (!data || reason || preparing) return
    setPreparing(true)
    setFailed(false)
    try {
      // Let the busy state paint before serializing the current page on the main thread.
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => setTimeout(resolve, 0))
      )
      if (!dialogRef.current) return
      const columns = data.columns.filter(({ index }) =>
        selected.includes(index)
      )
      const text = serializeTableExport(data, columns, header, format)
      const type = format === "csv" ? "text/csv" : "text/tab-separated-values"
      const url = URL.createObjectURL(
        new Blob([text], { type: type + ";charset=utf-8" })
      )
      const link = document.createElement("a")
      link.href = url
      link.download =
        filename.trim().replace(/[/\\:*?"<>|]/g, "_") + "." + format
      try {
        link.click()
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      setData(null)
      toast.success(feedback.started)
    } catch (error) {
      console.error("Table export failed", error)
      setFailed(true)
    } finally {
      setPreparing(false)
    }
  }

  return (
    <Dialog open={data !== null} onOpenChange={openChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="small"
          disabled={disabled}
          aria-describedby={describedBy}
          data-slot="table-export"
          className="active:brightness-95"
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
                className="rounded-full"
                disabled={preparing}
                value={filename}
                onChange={(event) => setFilename(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={id + "-format"}>{labels.format}</Label>
              <Select
                disabled={preparing}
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
                disabled={preparing}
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
                disabled={preparing}
                checked={header}
                onCheckedChange={(checked) => setHeader(checked === true)}
              />
              {labels.header}
            </Label>
            {(reason || failed) && (
              <p
                id={id + "-hint"}
                role={reason ? "status" : "alert"}
                className={
                  reason
                    ? "text-(length:--text-caption) text-muted-foreground"
                    : "text-(length:--text-caption) text-destructive"
                }
              >
                {reason ?? feedback.failed}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                onClick={() => void download()}
                disabled={preparing || !!reason}
                aria-busy={preparing}
                aria-describedby={reason || failed ? id + "-hint" : undefined}
              >
                {preparing ? feedback.preparing : labels.download}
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
