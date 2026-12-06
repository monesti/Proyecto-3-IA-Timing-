"use client";

import { useEffect, useState } from "react";
import { Check, Pause, Play, Timer } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatElapsedTime, getElapsedSeconds } from "./elapsed-time";
import type { ActiveTimerSession } from "@/features/today/types";

export function TimerControls({
  activeSession,
  accumulatedSeconds,
  taskTitle,
  serverNow,
  online,
  pending,
  onPause,
  onComplete,
}: {
  activeSession: ActiveTimerSession | null;
  accumulatedSeconds: number;
  taskTitle: string | null;
  serverNow: string;
  online: boolean;
  pending: boolean;
  onPause: () => void;
  onComplete: () => void;
}) {
  const sessionId = activeSession?.id ?? null;
  const startedAt = activeSession?.startedAt ?? null;
  const [elapsedState, setElapsedState] = useState<{
    sessionId: string;
    seconds: number;
  } | null>(null);
  const activeElapsedSeconds =
    sessionId && startedAt
      ? elapsedState?.sessionId === sessionId
        ? elapsedState.seconds
        : getElapsedSeconds(startedAt, serverNow)
      : 0;
  const elapsedSeconds =
    activeSession === null
      ? 0
      : accumulatedSeconds + activeElapsedSeconds;

  useEffect(() => {
    if (!sessionId || !startedAt) {
      return;
    }

    const elapsedAtSync = getElapsedSeconds(startedAt, serverNow);
    const syncedAt = performance.now();
    const intervalId = window.setInterval(() => {
      setElapsedState({
        sessionId,
        seconds:
          elapsedAtSync + Math.floor((performance.now() - syncedAt) / 1000),
      });
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [sessionId, serverNow, startedAt]);

  return (
    <Card
      aria-label={activeSession ? "Sesión activa" : "Temporizador"}
      className="border-primary/20 bg-card shadow-none"
    >
      <CardHeader className="gap-2">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex min-w-0 items-center gap-2 text-base">
            <Timer aria-hidden="true" />
            {activeSession ? "Sesión activa" : "Sin sesión activa"}
          </CardTitle>
          {activeSession && <Badge variant="secondary">En curso</Badge>}
        </div>
        <CardDescription className="break-words text-base text-foreground">
          {activeSession
            ? taskTitle ?? "Tarea activa"
            : "Elige una tarea pendiente para empezar a registrar tu tiempo."}
        </CardDescription>
      </CardHeader>
      {activeSession && (
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p
            aria-label="Tiempo transcurrido"
            className="font-semibold tabular-nums text-3xl tracking-tight sm:text-4xl"
          >
            {formatElapsedTime(elapsedSeconds)}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={!online || pending}
              aria-busy={pending}
              onClick={onPause}
            >
              <Pause aria-hidden="true" data-icon="inline-start" />
              Pausar
            </Button>
            <Button
              type="button"
              disabled={!online || pending}
              aria-busy={pending}
              onClick={onComplete}
            >
              <Check aria-hidden="true" data-icon="inline-start" />
              Completar
            </Button>
          </div>
        </CardContent>
      )}
      {!activeSession && (
        <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
          <Play aria-hidden="true" />
          <span>El botón Iniciar aparece junto a cada tarea pendiente.</span>
        </CardContent>
      )}
    </Card>
  );
}
