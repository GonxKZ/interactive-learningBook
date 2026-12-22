/**
 * Las láminas y las disecciones que un capítulo nombra. Mientras el libro se escribe, un capítulo ya
 * terminado puede nombrar una que todavía nadie ha hecho: si el plan la prevé, se deja su sitio. Si no está
 * ni en el plan, el nombre está mal escrito, y la construcción se para con el archivo y la línea.
 */
import { readFile } from 'node:fs/promises';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { capitulosDe } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { esperado } from '../editorial/alcance.ts';
import type { Defecto } from '../editorial/alcance.ts';
import { lineasDe } from '../editorial/ubicar.ts';

/** Lo que el autor ha escrito en `<Lamina>`. */
export interface Nombrada {
  readonly id: string;
  readonly pieza?: string | undefined;
  readonly recorrido?: string | undefined;
}

/** Vacío si está hecha o en el plan. */
function siNoExiste(
  componente: 'Lamina' | 'Diseccion',
  id: string,
  hechas: Iterable<string>,
  previstas: readonly string[],
): readonly Defecto[] {
  const candidatas = new Set([...hechas, ...previstas]);
  if (candidatas.has(id)) return [];
  const que = componente === 'Lamina' ? 'lámina' : 'disección';
  return [
    {
      componente,
      atributo: 'id',
      valor: id,
      problema: `no hay ninguna ${que} «${id}», ni hecha ni en el plan`,
      esperado: esperado(`el identificador de una ${que}`, id, candidatas),
    },
  ];
}

/** Lo que está mal en `<Diseccion id>`. */
export function defectosDeDiseccion(
  id: string,
  hechas: Iterable<string>,
  previstas: readonly string[],
): readonly Defecto[] {
  return siNoExiste('Diseccion', id, hechas, previstas);
}

/** Lo que está mal en la etiqueta. De una lámina prevista que aún no existe no se puede comprobar nada más. */
export function defectosAlNombrar(
  { id, pieza, recorrido }: Nombrada,
  laminas: ReadonlyMap<string, Lamina>,
  plan: readonly PlanDeVolumen[],
): readonly Defecto[] {
  const lamina = laminas.get(id);
  if (lamina === undefined) {
    const previstas = capitulosDe(plan).flatMap((capitulo) => capitulo.laminas);
    return siNoExiste('Lamina', id, laminas.keys(), previstas);
  }
  const mal = (
    atributo: 'pieza' | 'recorrido',
    valor: string | undefined,
    hay: readonly { readonly id: string }[],
  ): readonly Defecto[] => {
    const ids = hay.map((uno) => uno.id);
    if (valor === undefined || ids.includes(valor)) return [];
    const que = atributo === 'pieza' ? 'ninguna pieza' : 'ningún recorrido';
    return [
      {
        componente: 'Lamina',
        atributo,
        valor,
        problema: `«${id}» no tiene ${que} «${valor}»`,
        esperado: esperado(atributo === 'pieza' ? 'una de sus piezas' : 'uno de sus recorridos', valor, ids),
      },
    ];
  };
  return [...mal('pieza', pieza, lamina.piezas), ...mal('recorrido', recorrido, lamina.recorridos)];
}

/**
 * Los defectos con su archivo y su línea, para una página que no ha abierto `<Editorial>`. El capítulo sale
 * de la dirección, «/libro/ambito-y-vida/», y su archivo, del volumen en que lo pone el plan.
 */
export async function explicarDefectos(
  defectos: readonly Defecto[],
  direccion: string,
  plan: readonly PlanDeVolumen[],
): Promise<string> {
  const capitulo = /\/libro\/([^/]+)\//u.exec(direccion)?.[1];
  const volumen = plan.find(({ capitulos }) => capitulos.some(({ id }) => id === capitulo));
  const archivo =
    capitulo === undefined || volumen === undefined ? null : `contenido/v${volumen.numero}/${capitulo}.mdx`;
  const texto = archivo === null ? '' : await readFile(archivo, 'utf8').catch(() => '');
  return defectos
    .map(({ componente, atributo, valor, problema, esperado: seEsperaba }) => {
      const lineas = lineasDe(texto, componente, atributo, valor);
      const donde = lineas.length === 0 ? (archivo ?? direccion) : `${archivo ?? ''}:${lineas.join(', ')}`;
      return `${donde}: <${componente} ${atributo}="${valor}">: ${problema}. ${seEsperaba}`;
    })
    .join('\n');
}
