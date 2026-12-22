/** Para leer un instrumento como lo lee quien no ve el dibujo: qué se hizo, qué se contó y qué dice cada pieza. */
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

type MotorDe<Estado, Accion, Suceso> = Pick<
  Motor<never, Estado, Accion, Suceso>,
  'describir' | 'reducir' | 'narrar' | 'piezas' | 'examinar'
>;

export interface Paso<Estado> {
  readonly antes: Estado;
  readonly despues: Estado;
  /** «Se piden 5 KiB → `a` pide 5 KiB…». */
  readonly texto: string;
  readonly citadas: readonly string[];
}

/** Da los pasos uno a uno. Después de cada acción, `sigue` dice cuál es la siguiente si queda algo a medias. */
export function contar<Estado, Accion, Suceso>(
  motor: MotorDe<Estado, Accion, Suceso>,
  inicial: Estado,
  acciones: readonly Accion[],
  sigue: (estado: Estado) => Accion | null = () => null,
): readonly Paso<Estado>[] {
  const pasos: Paso<Estado>[] = [];
  let antes = inicial;
  const dar = (accion: Accion): void => {
    const { estado: despues, sucesos } = motor.reducir(antes, accion);
    const narraciones = sucesos.map((suceso) => motor.narrar(suceso));
    pasos.push({
      antes,
      despues,
      texto: `${motor.describir(accion, antes)} → ${narraciones.map(({ texto }) => texto).join(' ')}`,
      citadas: narraciones.flatMap(({ piezas = [] }) => piezas),
    });
    antes = despues;
  };
  for (const accion of acciones) {
    dar(accion);
    for (let otra = sigue(antes); otra !== null; otra = sigue(antes)) dar(otra);
  }
  return pasos;
}

function todas<Estado>(
  motor: Pick<MotorDe<Estado, never, never>, 'piezas' | 'examinar'>,
  estado: Estado,
): ReadonlyMap<string, PiezaViva> {
  const vistas = new Map<string, PiezaViva>();
  const cola = [...motor.piezas(estado)];
  for (const id of cola) {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) continue;
    vistas.set(id, pieza);
    cola.push(...pieza.partes);
  }
  return vistas;
}

/** Las piezas que valen otra cosa, contienen otras o aparecen y desaparecen entre dos estados. */
export function cambiadas<Estado>(
  motor: Pick<MotorDe<Estado, never, never>, 'piezas' | 'examinar'>,
  { antes, despues }: Pick<Paso<Estado>, 'antes' | 'despues'>,
): readonly string[] {
  const [unas, otras] = [todas(motor, antes), todas(motor, despues)];
  const loQueCuenta = (pieza: PiezaViva | undefined): string => JSON.stringify([pieza?.valor, pieza?.partes]);
  return [...new Set([...unas.keys(), ...otras.keys()])]
    .filter((id) => loQueCuenta(unas.get(id)) !== loQueCuenta(otras.get(id)))
    .toSorted();
}

/** Una pieza en una línea, con todo lo que enseña. */
export function ficha(pieza: PiezaViva | null): string {
  if (pieza === null) return 'no existe';
  const { padre, nombre, valor, explicacion, cifras = [], relaciones, partes } = pieza;
  return [
    `${nombre} (en ${padre ?? 'el dibujo'}): ${valor}. ${explicacion}`,
    ...cifras.map((cifra) => `${cifra.nombre}: ${cifra.valor} (${cifra.categoria})`),
    ...relaciones.map((relacion) => `${relacion.tipo} ${relacion.hacia}: ${relacion.explicacion}`),
    ...(partes.length === 0 ? [] : [`contiene ${partes.join(' ')}`]),
  ].join('\n');
}
