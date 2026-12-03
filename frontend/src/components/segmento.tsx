"use client";

/**
 * Control segmentado: elegir una vista entre pocas (Abiertas / Cerradas, Riesgo / Reorden).
 *
 * Radios nativos ocultos con la etiqueta como caja: se navega con flechas y se anuncia como grupo,
 * sin reimplementar nada de eso. Patrón simap-diseno: chips en píldora separados; el elegido va
 * relleno de tinta (`--texto`) con texto del lienzo, no en azul. 48 px en móvil, 40 px en escritorio.
 */

export function Segmento<T extends string>({
  nombre,
  leyenda,
  opciones,
  valor,
  alCambiar,
}: {
  readonly nombre: string;
  readonly leyenda: string;
  readonly opciones: readonly (readonly [T, string])[];
  readonly valor: T;
  readonly alCambiar: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">{leyenda}</legend>
      <div className="flex max-w-full flex-wrap gap-2">
        {opciones.map(([v, etiqueta]) => (
          <label
            key={v}
            className={[
              "flex h-12 shrink-0 cursor-pointer items-center rounded-full border px-4 text-[0.875rem] transition-colors lg:h-10",
              "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accion",
              valor === v
                ? "border-texto bg-texto font-semibold text-lienzo"
                : "border-borde-control bg-superficie font-medium text-texto hover:border-texto-tenue",
            ].join(" ")}
          >
            <input type="radio" name={nombre} className="sr-only" checked={valor === v} onChange={() => alCambiar(v)} />
            {etiqueta}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
