/**
 * La actividad del patrón. El lector avanza hecho a hecho, o empieza por la pareja que quiera: lo que no puede
 * es saltarse lo que hace falta antes.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { estudioDe, LINEA } from './hechos.ts';
import type { Hecho } from './hechos.ts';
import { noProcede } from './modelo.ts';
import type { Encajando, Maquina } from './modelo.ts';
import { examinar } from './piezas.ts';

const pendientes = (estado: Encajando): readonly Hecho[] =>
  estudioDe(estado).hechos.filter(({ id: suyo }) => !estado.hechos.includes(suyo));

const YA_ESTA = 'Ya está todo hecho. Cambia la línea para empezar otra vez.';

/** Lo siguiente que le puede pasar a una pieza. Una pareja reparte entre sus capas. */
function deLaPieza(estado: Encajando, pieza: IdPieza): Hecho | null {
  const suyas = pendientes(estado);
  const [, c, p] = /^pareja-(\d+)-(\d+)$/u.exec(pieza) ?? [];
  const deDentro = c === undefined || p === undefined ? null : `capa-${c}-${p}-`;
  return (
    suyas.find((hecho) => hecho.pieza === pieza || (deDentro !== null && hecho.pieza.startsWith(deDentro))) ??
    null
  );
}

function hacer(estado: Encajando, hecho: Hecho) {
  const falta = estudioDe(estado).hechos.find(
    ({ id: suyo }) => hecho.tras.includes(suyo) && !estado.hechos.includes(suyo),
  );
  if (falta !== undefined) return noProcede(`Antes hay que hacer otra cosa: ${minuscula(falta.describir)}.`);
  return {
    procede: true,
    estado: { ...estado, hechos: [...estado.hechos, hecho.id] },
    texto: hecho.texto,
    tocadas: [...hecho.tocadas, LINEA],
  } as const;
}

const minuscula = (texto: string): string => texto.charAt(0).toLowerCase() + texto.slice(1);

export const encajando: Maquina<Encajando> = {
  aplicar: (estado, accion) => {
    const [primero] = pendientes(estado);
    if (accion.tipo === 'elegir') {
      const suyo = deLaPieza(estado, accion.pieza);
      if (suyo !== null) return hacer(estado, suyo);
      return noProcede(
        examinar(estado, accion.pieza) === null
          ? 'Ahí no hay nada que encajar.'
          : primero === undefined
            ? YA_ESTA
            : 'A esa pieza ya no le queda nada por hacer.',
      );
    }
    if (primero === undefined) return noProcede(YA_ESTA);
    if (accion.tipo === 'seguir') return hacer(estado, primero);
    const faltan = pendientes(estado);
    return {
      procede: true,
      estado: { ...estado, hechos: [...estado.hechos, ...faltan.map(({ id: suyo }) => suyo)] },
      texto: faltan.at(-1)?.texto ?? YA_ESTA,
      tocadas: [LINEA, ...faltan.flatMap(({ tocadas }) => tocadas)],
    };
  },
  siguiente: (estado) => (pendientes(estado).length === 0 ? null : { tipo: 'seguir' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'terminar') return 'Deducir todo lo que falta';
    const suyo = accion.tipo === 'elegir' ? deLaPieza(estado, accion.pieza) : pendientes(estado)[0];
    return suyo?.describir ?? 'Seguir encajando';
  },
  piezas: () => [LINEA],
  examinar,
};
