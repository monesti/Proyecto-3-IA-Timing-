"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Download } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getLocalDateString } from "@/lib/local-date";
import { exportTasksCsv, type CsvExportResult } from "./actions";
import { getCsvQuickRange, validateCsvRange, type DateRange } from "./csv";

export function CsvForm() {
  const [range, setRange] = useState<DateRange | null>(null);
  const [result, setResult] = useState<CsvExportResult | null>(null);
  const [requestError, setRequestError] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const today = getLocalDateString(new Date());
    setRange({ from: today, to: today });
  }, []);

  function applyQuickRange(preset: "last7" | "last30") {
    if (!range) {
      return;
    }

    setRange(getCsvQuickRange(preset, getLocalDateString(new Date())));
    setResult(null);
    setRequestError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!range) {
      return;
    }

    const validationError = validateCsvRange(range);
    if (validationError) {
      setResult(null);
      setRequestError(validationError);
      return;
    }

    setResult(null);
    setRequestError("");
    startTransition(async () => {
      try {
        const exportResult = await exportTasksCsv(range);
        if (!exportResult.ok) {
          setResult(exportResult);
          return;
        }

        setResult(exportResult);
        if (exportResult.rowCount === 0) {
          return;
        }

        const blob = new Blob(["\uFEFF", exportResult.csv], {
          type: "text/csv;charset=utf-8",
        });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = exportResult.filename;
        anchor.click();
        URL.revokeObjectURL(url);
      } catch {
        setRequestError(
          "No se pudo preparar la descarga. Comprueba tu conexión e inténtalo de nuevo.",
        );
      }
    });
  }

  return (
    <section aria-labelledby="csv-export-title">
      <Card>
        <CardHeader>
          <CardTitle id="csv-export-title">Exportar tareas a CSV</CardTitle>
          <CardDescription>
            El rango incluye las fechas inicial y final. Se exportan tareas con
            vencimiento, bloque o sesión dentro de esas fechas.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="csv-from">Fecha inicial</FieldLabel>
                <Input
                  id="csv-from"
                  type="date"
                  required
                  value={range?.from ?? ""}
                  disabled={!range || pending}
                  onChange={(event) => {
                    const from = event.currentTarget.value;
                    setRange((current) =>
                      current ? { ...current, from } : current,
                    );
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="csv-to">Fecha final</FieldLabel>
                <Input
                  id="csv-to"
                  type="date"
                  required
                  value={range?.to ?? ""}
                  disabled={!range || pending}
                  onChange={(event) => {
                    const to = event.currentTarget.value;
                    setRange((current) =>
                      current ? { ...current, to } : current,
                    );
                  }}
                />
              </Field>
            </FieldGroup>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!range || pending}
                onClick={() => applyQuickRange("last7")}
              >
                Últimos 7 días
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!range || pending}
                onClick={() => applyQuickRange("last30")}
              >
                Últimos 30 días
              </Button>
              <Button type="submit" disabled={!range || pending}>
                <Download data-icon="inline-start" aria-hidden="true" />
                {pending ? "Preparando CSV…" : "Descargar CSV"}
              </Button>
            </div>
          </form>

          {pending && (
            <p role="status" className="text-sm text-muted-foreground">
              Preparando la exportación…
            </p>
          )}
          {requestError && (
            <Alert variant="destructive">
              <AlertTitle>No se pudo exportar</AlertTitle>
              <AlertDescription>{requestError}</AlertDescription>
            </Alert>
          )}
          {result && !result.ok && (
            <Alert variant="destructive">
              <AlertTitle>No se pudo exportar</AlertTitle>
              <AlertDescription>{result.message}</AlertDescription>
            </Alert>
          )}
          {result?.ok && result.rowCount === 0 && (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No hay tareas para exportar</EmptyTitle>
                <EmptyDescription>
                  No se encontraron tareas con vencimiento, bloques o sesiones
                  dentro del rango seleccionado.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
          {result?.ok && result.rowCount > 0 && (
            <p role="status" className="text-sm text-muted-foreground">
              Archivo descargado con {result.rowCount}{" "}
              {result.rowCount === 1 ? "tarea" : "tareas"}.
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
