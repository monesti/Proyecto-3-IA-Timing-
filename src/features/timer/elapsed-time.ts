export function getElapsedSeconds(
  startedAt: string,
  serverNow: string,
): number {
  const startedAtMs = Date.parse(startedAt);
  const serverNowMs = Date.parse(serverNow);

  if (!Number.isFinite(startedAtMs) || !Number.isFinite(serverNowMs)) {
    throw new RangeError("Las marcas de tiempo de la sesión no son válidas.");
  }

  return Math.max(0, Math.floor((serverNowMs - startedAtMs) / 1000));
}

export function sumClosedSessionSeconds(
  sessions: readonly {
    startedAt: string;
    endedAt: string | null;
  }[],
): number {
  return sessions.reduce(
    (total, session) =>
      session.endedAt
        ? total + getElapsedSeconds(session.startedAt, session.endedAt)
        : total,
    0,
  );
}

export function formatElapsedTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    throw new RangeError("El tiempo transcurrido debe ser un número no negativo.");
  }

  const seconds = Math.floor(totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  return [hours, minutes, remainingSeconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}
