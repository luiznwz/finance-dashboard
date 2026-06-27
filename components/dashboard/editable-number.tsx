"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Input numérico que solo confirma el cambio al salir (blur) o con Enter. */
export function EditableNumber({
  value,
  onCommit,
  className,
}: {
  value: number;
  onCommit: (n: number) => void;
  className?: string;
}) {
  const [text, setText] = useState(String(value));
  const [prevValue, setPrevValue] = useState(value);

  // Si el valor externo cambia, re-sincroniza el texto (patrón recomendado
  // por React: ajustar estado en render, no en un efecto).
  if (value !== prevValue) {
    setPrevValue(value);
    setText(String(value));
  }

  const commit = () => {
    const cleaned = text.replace(/[^0-9.\-]/g, "");
    const n = Number(cleaned);
    // Entrada vacía o no numérica: revertir al valor anterior, no escribir basura.
    if (cleaned === "" || !Number.isFinite(n)) {
      setText(String(value));
      return;
    }
    onCommit(n);
    setText(String(n));
  };

  return (
    <Input
      inputMode="decimal"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      className={cn("h-7 w-24 px-2 py-1 text-xs font-bold", className)}
    />
  );
}
