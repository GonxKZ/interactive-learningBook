/** Lo que se cuenta de cada turno: qué han hecho los hilos, juntando a los que han hecho lo mismo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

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

/** Lo que lanza el primero de todos. */
const loLanzaTodo = ({ quienes, esperan }: Configuracion): string =>
  `${quienes === 'personajes' ? 'empieza el fotograma, lanza' : 'lanza'} ${plural(esperan, PALABRAS[quienes].padre)}`;

function hacen({ que, quienes, configuracion, ocupadas, maximo, solo, losDemas }: Hacen): string {
  const { padre, hijo } = PALABRAS[configuracion.quienes];
  const sinFibras = configuracion.para === 'el-hilo';
  const cuantos = quienes.length;
  const hilos = conMayuscula(plural(cuantos, 'hilo'));
  const varios = cuantos > 1;
  switch (que) {
    case 'lanza-todo':
      return `El hilo ${String(quienes[0] ?? 1)} ${loLanzaTodo(configuracion)} y tiene que esperar${configuracion.esperan === 1 ? 'lo' : 'los'}. Deja su fibra en la lista y coge otra.`;
    case 'lanza': {
      const suyos = plural(configuracion.hijos, hijo);
      const lo = configuracion.hijos === 1 ? 'lo' : 'los';
      const queHacen = varios
        ? `${hilos} cogen un ${padre} cada uno, lanzan ${suyos} y tienen que esperar${lo}.`
        : `${hilos} coge un ${padre}, lanza ${suyos} y tiene que esperar${lo}.`;
      return ocupadas === null ? queHacen : `${queHacen} Hay ${String(ocupadas)} fibras ocupadas.`;
    }
    case 'se-duerme': {
      const suyos = plural(configuracion.hijos, hijo);
      const hasta = `hasta que acabe${configuracion.hijos === 1 ? '' : 'n'}`;
      return varios
        ? `${hilos} cogen un ${padre} cada uno, lanzan ${suyos} y se duermen ${hasta}.`
        : `${hilos} coge un ${padre}, lanza ${suyos} y se duerme ${hasta}.`;
    }
    case 'duerme':
      return varios ? 'Los demás siguen dormidos.' : 'El otro sigue dormido.';
    case 'hijo':
      return varios ? `${hilos} hacen un ${hijo} cada uno.` : `${hilos} hace un ${hijo}.`;
    case 'sigue':
      if (sinFibras)
        return varios
          ? `${conMayuscula(plural(cuantos, padre))} ya tienen todos sus ${hijo}s. Sus hilos se despiertan y los acaban.`
          : `Un ${padre} ya tiene todos sus ${hijo}s. Su hilo se despierta y lo acaba.`;
      return varios
        ? `${conMayuscula(plural(cuantos, padre))} ya tienen todos sus ${hijo}s, y acaban.`
        : `Un ${padre} ya tiene todos sus ${hijo}s, y acaba.`;
    case 'acaba-todo':
      return `${configuracion.quienes === 'personajes' ? 'El fotograma ya lo tiene todo' : configuracion.esperan === 1 ? 'El que lo lanzó ya lo tiene' : 'El que los lanzó ya los tiene todos'}, y acaba. Han llegado a hacer falta ${String(maximo)} fibras.`;
    case 'nada':
      if (solo) return 'Nadie tiene nada que hacer.';
      if (!losDemas) return `${hilos} no tiene${varios ? 'n' : ''} nada que hacer.`;
      return varios ? 'Los demás no tienen nada que hacer.' : 'El otro no tiene nada que hacer.';
  }
}

function texto(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'hacen':
      return hacen(suceso);
    case 'sin-fibras': {
      const { hilo, raiz, otros, configuracion } = suceso;
      const { fibras, esperan } = configuracion;
      const coge = raiz
        ? `${loLanzaTodo(configuracion)} y tendría que esperar${esperan === 1 ? 'lo' : 'los'}`
        : otros
          ? 'coge otro y también tendría que esperar'
          : `coge un ${PALABRAS[configuracion.quienes].padre} y tendría que esperar`;
      return `El hilo ${String(hilo)} ${coge}, pero ${fibras === 1 ? 'la única fibra está ocupada' : `las ${String(fibras)} fibras están ocupadas`}. El programa se rinde.`;
    }
    case 'dormidos':
      return `No queda ninguno despierto, y en la cola hay ${enLaCola(suceso)}. No acaba nunca.`;
    case 'han-acabado': {
      const { maximo, configuracion } = suceso;
      const { esperan, quienes } = configuracion;
      const { padre } = PALABRAS[quienes];
      const todos =
        esperan === 1 ? `Ya ha acabado el ${padre}` : `Ya han acabado los ${enLetras(esperan)} ${padre}s`;
      return `${todos}. Ha llegado a haber ${plural(maximo, 'hilo')} dormido${maximo === 1 ? '' : 's a la vez'}.`;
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
  const seCierra = suceso.tipo !== 'hacen' || suceso.que === 'acaba-todo';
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
