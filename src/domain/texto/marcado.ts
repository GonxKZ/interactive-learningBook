/**
 * Marcado mínimo para los textos que viven en datos: fichas de piezas, relaciones, términos, mitos.
 *
 *   `código`   *énfasis*   **fuerza**   [[linea-de-cache]]   [[linea-de-cache|las líneas]]
 *
 * Los dobles corchetes enlazan con la ontología. Así, hasta la explicación más pequeña de una pieza
 * queda cosida al resto del libro. Las marcas no se anidan; una marca sin cerrar es texto corriente.
 */
import type { IdTermino } from '../compartido/identificadores.ts';

export type Fragmento =
  | { readonly clase: 'texto' | 'codigo' | 'enfasis' | 'fuerza'; readonly texto: string }
  | { readonly clase: 'termino'; readonly id: IdTermino; readonly texto: string | null };

const MARCAS =
  /`(?<codigo>[^`]+)`|\*\*(?<fuerza>[^*]+)\*\*|\*(?<enfasis>[^*]+)\*|\[\[(?<id>[a-z0-9-]+)(?:\|(?<rotulo>[^\]]+))?\]\]/gu;

export function analizarMarcado(fuente: string): readonly Fragmento[] {
  const fragmentos: Fragmento[] = [];
  let leido = 0;
  for (const hallazgo of fuente.matchAll(MARCAS)) {
    if (hallazgo.index > leido)
      fragmentos.push({ clase: 'texto', texto: fuente.slice(leido, hallazgo.index) });
    const { codigo, fuerza, enfasis, id, rotulo } = hallazgo.groups ?? {};
    if (codigo !== undefined) fragmentos.push({ clase: 'codigo', texto: codigo });
    else if (fuerza !== undefined) fragmentos.push({ clase: 'fuerza', texto: fuerza });
    else if (enfasis !== undefined) fragmentos.push({ clase: 'enfasis', texto: enfasis });
    else if (id !== undefined) fragmentos.push({ clase: 'termino', id, texto: rotulo ?? null });
    leido = hallazgo.index + hallazgo[0].length;
  }
  if (leido < fuente.length) fragmentos.push({ clase: 'texto', texto: fuente.slice(leido) });
  return fragmentos;
}

/** Inversa de `analizarMarcado`. */
export function escribirMarcado(fragmentos: readonly Fragmento[]): string {
  return fragmentos
    .map((fragmento) => {
      switch (fragmento.clase) {
        case 'texto':
          return fragmento.texto;
        case 'codigo':
          return `\`${fragmento.texto}\``;
        case 'fuerza':
          return `**${fragmento.texto}**`;
        case 'enfasis':
          return `*${fragmento.texto}*`;
        case 'termino':
          return fragmento.texto === null ? `[[${fragmento.id}]]` : `[[${fragmento.id}|${fragmento.texto}]]`;
      }
    })
    .join('');
}

/** Sin marcas, para lectores de pantalla, búsqueda e índices. `nombrar` da el nombre de cada término. */
export function aTextoPlano(fuente: string, nombrar: (id: IdTermino) => string): string {
  return analizarMarcado(fuente)
    .map((fragmento) =>
      fragmento.clase === 'termino' ? (fragmento.texto ?? nombrar(fragmento.id)) : fragmento.texto,
    )
    .join('');
}

export function terminosMencionados(fuente: string): readonly IdTermino[] {
  return analizarMarcado(fuente).flatMap((fragmento) =>
    fragmento.clase === 'termino' ? [fragmento.id] : [],
  );
}
