"use client";
import { useState, useRef } from "react";
import { useLocale } from "./i18n";
import { Button } from "./ui/button";

export function ShareCard({
  title,
  value,
  note,
  demo,
}: {
  title: string;
  value: string;
  note: string;
  demo: boolean;
}) {
  const pl = useLocale().language === "pl";
  const [named, setNamed] = useState(false),
    [height, setHeight] = useState(1350),
    [msg, setMsg] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  function draw(c: HTMLCanvasElement | null) {
    canvas.current = c;
    if (!c) return;
    const g = c.getContext("2d");
    if (!g) return;
    g.fillStyle = "#090d13";
    g.fillRect(0, 0, 1080, height);
    const label = (s: string, y: number, size: number, color = "#e7edf4") => {
      g.font = "bold " + size + "px system-ui";
      g.fillStyle = color;
      g.fillText(s, 78, y, 920);
    };
    label(
      "GYM DNA   /   " +
        (demo
          ? pl
            ? "SYMULACJA"
            : "SYNTHETIC"
          : pl
            ? "WYNIK OSOBISTY"
            : "PERSONAL RESULT"),
      125,
      36,
      "#62e6b1",
    );
    for (let i = 0; i < 48; i++) {
      const h = Math.sin(i * 0.22) * 66;
      g.fillStyle = i % 2 ? "#6887ff" : "#62e6b1";
      g.fillRect(80 + i * 19, height * 0.32 - h, 9, h * 2 || 4);
    }
    label(
      value,
      height * 0.6,
      146,
      value.startsWith("-") ? "#e87575" : "#62e6b1",
    );
    label(
      named ? title : pl ? "Mój profil treningowy" : "My training data",
      height * 0.6 + 95,
      46,
    );
    label(note, height * 0.6 + 160, 34, "#c0cad8");
    label(
      pl
        ? "Obserwacja osobista • Bez dowodu przyczynowości"
        : "Personal observation • Not causal evidence",
      height - 110,
      29,
    );
    label(
      "GYM DNA     /     YOUR TRAINING. DECODED.",
      height - 56,
      24,
      "#84939e",
    );
  }
  async function exportFile(native: boolean) {
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.current?.toBlob(resolve, "image/png"),
      );
      if (!blob) throw Error();
      const file = new File([blob], "gym-dna.png", { type: "image/png" });
      if (demo && native && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      setMsg(pl ? "Pobrano plik PNG" : "PNG downloaded");
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setMsg(pl ? "Eksport nie powiódł się" : "Could not export");
    }
  }
  return (
    <details className="lab-share">
      <summary>{pl ? "Udostępnij wynik" : "Share result"}</summary>
      <p>
        {pl
          ? "Podgląd prywatny. Grafika powstaje na tym urządzeniu."
          : "Private preview. Created on this device."}
      </p>
      {!demo && <p className="tiny muted">{pl ? "Wynik osobisty: pobierz kopię dla siebie. Udostępnianie z aplikacji jest dostępne tylko dla danych demonstracyjnych." : "Personal result: download a copy for yourself. In-app sharing is available only for demonstration data."}</p>}
      <label>
        <input
          type="checkbox"
          checked={named}
          onChange={(e) => setNamed(e.target.checked)}
        />{" "}
        {pl ? "Pokaż nazwy ćwiczeń" : "Include exercise names"}
      </label>
      <select
        aria-label={pl ? "Format grafiki" : "Image ratio"}
        className="select"
        value={height}
        onChange={(e) => setHeight(+e.target.value)}
      >
        <option value="1080">1:1</option>
        <option value="1350">4:5</option>
        <option value="1920">9:16</option>
      </select>
      <canvas ref={draw} width="1080" height={height} aria-label={note} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void exportFile(false)}>PNG ↓</Button>
        {demo && typeof navigator !== "undefined" &&
          typeof navigator.share === "function" && (
            <Button variant="outline" onClick={() => void exportFile(true)}>
              {pl ? "Udostępnij" : "Share"}
            </Button>
          )}
      </div>
      <span role="status">{msg}</span>
    </details>
  );
}
