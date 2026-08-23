export type ParsedIcsEvent = {
  title: string;
  startTime: Date;
  endTime: Date;
};

function unfoldIcsLines(content: string): string[] {
  const raw = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const lines: string[] = [];

  for (const line of raw) {
    if (line.startsWith(" ") || line.startsWith("\t")) {
      lines[lines.length - 1] += line.slice(1);
    } else {
      lines.push(line);
    }
  }

  return lines;
}

function parseIcsDateValue(value: string): Date | null {
  const trimmed = value.trim();

  if (/^\d{8}T\d{6}Z$/.test(trimmed)) {
    return new Date(
      `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}T${trimmed.slice(9, 11)}:${trimmed.slice(11, 13)}:${trimmed.slice(13, 15)}Z`
    );
  }

  if (/^\d{8}T\d{6}$/.test(trimmed)) {
    return new Date(
      `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}T${trimmed.slice(9, 11)}:${trimmed.slice(11, 13)}:${trimmed.slice(13, 15)}`
    );
  }

  if (/^\d{8}$/.test(trimmed)) {
    return new Date(`${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}T00:00:00`);
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseIcsProperty(line: string): { name: string; value: string } | null {
  const colonIndex = line.indexOf(":");
  if (colonIndex === -1) return null;

  const namePart = line.slice(0, colonIndex);
  const value = line.slice(colonIndex + 1);
  const name = namePart.split(";")[0]?.toUpperCase();

  if (!name) return null;
  return { name, value };
}

function unescapeIcsText(value: string): string {
  return value
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

export function parseIcsContent(content: string): ParsedIcsEvent[] {
  const lines = unfoldIcsLines(content);
  const events: ParsedIcsEvent[] = [];

  let inEvent = false;
  let title = "";
  let startTime: Date | null = null;
  let endTime: Date | null = null;

  const flushEvent = () => {
    if (!startTime || !endTime || endTime <= startTime) return;
    events.push({
      title: title.trim() || "Kursus",
      startTime,
      endTime,
    });
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed === "BEGIN:VEVENT") {
      inEvent = true;
      title = "";
      startTime = null;
      endTime = null;
      continue;
    }

    if (trimmed === "END:VEVENT") {
      if (inEvent) flushEvent();
      inEvent = false;
      continue;
    }

    if (!inEvent) continue;

    const prop = parseIcsProperty(trimmed);
    if (!prop) continue;

    switch (prop.name) {
      case "SUMMARY":
        title = unescapeIcsText(prop.value);
        break;
      case "DTSTART":
        startTime = parseIcsDateValue(prop.value);
        break;
      case "DTEND":
        endTime = parseIcsDateValue(prop.value);
        break;
    }
  }

  return events;
}
