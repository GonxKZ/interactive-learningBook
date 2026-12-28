/** Lo que se cuenta de cada turno: qué han hecho los hilos, juntando a los que han hecho lo mismo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Estado, Suceso } from './motor.ts';

const CIFRAS = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
const enLetras = (cuantos: number): string => CIFRAS[cuantos] ?? String(cuantos);
const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** Cómo se llaman los que esperan y los que lanzan ellos. */
export const PALABRAS = {
  trabajos: { padre: 'trabajo', hijo: 'hijo' },
  personajes: { padre: 'personaje', hijo: 'rayo' },
} as const;

const plural = (cuantos: number, palabra: string): string =>
  `${enLetras(cuantos)} ${palabra}${cuantos === 1 ? '' : 's'}`;

type Hacen = Extract<Suceso, { tipo: 'hacen' }>;

function hacen({ que, quienes, configuracion, ocupadas, maximo, solo }: Hacen): string {
  const { padre, hijo } = PALABRAS[configuracion.quienes];
  const cuantos = quienes.length;
  const hilos = conMayuscula(plural(cuantos, 'hilo'));
  const varios = cuantos > 1;
  switch (que) {
    case 'lanza-todo':
      return `El hilo ${String(quienes[0] ?? 1)} ${configuracion.quienes === 'personajes' ? 'empieza el fotograma. Lanza' : 'lanza'} ${plural(configuracion.esperan, padre)} y tiene que esperar${configuracion.esperan === 1 ? 'lo' : 'los'}. Deja su fibra en la lista y coge otra.`;
    case 'lanza': {
      const suyos = plural(configuracion.hijos, hijo);
      const lo = configuracion.hijos === 1 ? 'lo' : 'los';
      const queHacen = varios
        ? `${hilos} cogen un ${padre} cada uno, lanzan ${suyos} y tienen que esperar${lo}.`
        : `${hilos} coge un ${padre}, lanza ${suyos} y tiene que esperar${lo}.`;
      return ocupadas === null ? queHacen : `${queHacen} Hay ${String(ocupadas)} fibras ocupadas.`;
    }
    case 'hijo':
      return varios ? `${hilos} hacen un ${hijo} cada uno.` : `${hilos} hace un ${hijo}.`;
    case 'sigue':
      return varios
        ? `${conMayuscula(plural(cuantos, padre))} ya tienen todos sus ${hijo}s, y acaban.`
        : `Un ${padre} ya tiene todos sus ${hijo}s, y acaba.`;
    case 'acaba-todo':
      return `${configuracion.quienes === 'personajes' ? 'El fotograma ya lo tiene todo' : configuracion.esperan === 1 ? 'El que lo lanzó ya lo tiene' : 'El que los lanzó ya los tiene todos'}, y acaba. Han llegado a hacer falta ${String(maximo)} fibras.`;
    case 'nada':
      return solo
        ? 'Nadie tiene nada que hacer.'
        : varios
          ? 'Los demás no tienen nada que hacer.'
          : 'El otro no tiene nada que hacer.';
  }
}

function texto(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'hacen':
      return hacen(suceso);
    case 'sin-fibras': {
      const { hilo, otros, configuracion } = suceso;
      const { fibras } = configuracion;
      const coge = otros
        ? 'coge otro y también tendría que esperar'
        : `coge un ${PALABRAS[configuracion.quienes].padre} y tendría que esperar`;
      return `El hilo ${String(hilo)} ${coge}, pero ${fibras === 1 ? 'la única fibra está ocupada' : `las ${String(fibras)} fibras están ocupadas`}. Se para todo.`;
    }
    case 'no-procede':
      return 'Ya no hay nada más que hacer.';
  }
}

export function narrar(suceso: Suceso): Narracion {
  const deHilo = (cual: number): IdPieza => `hilo/${String(cual)}`;
  if (suceso.tipo === 'no-procede') return { texto: texto(suceso), piezas: ['cola'] };
  const { hilos } = suceso.configuracion;
  // Cuando se acaba o se para, los demás se quedan sin nada que hacer.
  const seCierra = suceso.tipo === 'sin-fibras' || suceso.que === 'acaba-todo';
  const quienes = seCierra ? Array.from({ length: hilos }, (_, cual) => cual + 1) : suceso.quienes;
  const fibras = suceso.tipo === 'hacen' ? suceso.tocadas.map((cual) => `fibra/${String(cual)}`) : [];
  return { texto: texto(suceso), piezas: [...quienes.map(deHilo), ...fibras, 'fibras', 'cola'] };
}

export const describir = (_: Accion, { fin }: Estado): string =>
  fin === null ? 'Que cada hilo haga algo' : 'No queda nada que hacer';

/** Lo que hay en la cola, dicho con las palabras de la historia. */
export function enLaCola({ cola, configuracion }: Pick<Estado, 'cola' | 'configuracion'>): string {
  const { padre, hijo } = PALABRAS[configuracion.quienes];
  const cuantos = (clase: 'padre' | 'hijo'): number => cola.filter((uno) => uno.clase === clase).length;
  const trozos = [
    ...(cola.some(({ clase }) => clase === 'raiz') ? ['el que los lanza'] : []),
    ...(cuantos('padre') > 0
      ? [`${String(cuantos('padre'))} ${padre}${cuantos('padre') === 1 ? '' : 's'}`]
      : []),
    ...(cuantos('hijo') > 0 ? [`${String(cuantos('hijo'))} ${hijo}${cuantos('hijo') === 1 ? '' : 's'}`] : []),
  ];
  return trozos.length === 0 ? 'nada' : trozos.join(' y ');
}
