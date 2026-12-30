/** Lo que se puede cambiar en la escena libre antes de empezar: qué páginas van a entrar. */
import { PAGINA, esPagina } from '#dominio/instrumentos/ins-arbol-de-tablas/arbol.ts';
import type { Configuracion, Orden } from '#dominio/instrumentos/ins-arbol-de-tablas/estado.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';
import { literal } from '#dominio/texto/marcado.ts';

/** Con más, la lista no se lee. */
const PAGINAS_ESCRITAS = 32;
const CUANTAS = 16;
const SALTOS = [1, 512, 512 ** 2] as const;

const hexadecimal = (pagina: number): string => `0x${(pagina * PAGINA).toString(16)}`;

/** «0x401000, 0x7ffd5a3c1000»: una dirección cualquiera de cada página que tiene que entrar. */
export function leerDirecciones(texto: string): readonly number[] | { readonly error: string } {
  const partes = texto.split(/[\s,;]+/u).filter((parte) => parte !== '');
  if (partes.length === 0) return { error: 'Escribe por lo menos una dirección, como 0x401000.' };
  if (partes.length > PAGINAS_ESCRITAS) {
    return { error: `Caben ${PAGINAS_ESCRITAS} direcciones, y has escrito ${partes.length}.` };
  }
  const paginas: number[] = [];
  for (const parte of partes) {
    const cifras = /^(?:0x)?([\da-f]{1,12})$/iu.exec(parte)?.[1];
    const pagina = cifras === undefined ? -1 : Math.floor(Number.parseInt(cifras, 16) / PAGINA);
    if (!esPagina(pagina)) {
      return { error: `«${literal(parte)}» no es una dirección del programa. Van de 0x0 a 0x7fffffffffff.` };
    }
    if (paginas.includes(pagina)) {
      return {
        error: `«${literal(parte)}» cae en la página ${hexadecimal(pagina)}, que ya está en la lista.`,
      };
    }
    paginas.push(pagina);
  }
  return paginas;
}

const DESDE = 0x400;
const enFila = (salto: number): readonly Orden[] =>
  Array.from({ length: CUANTAS }, (_, i) => ({ tipo: 'poner', pagina: DESDE + i * salto }));

const REPARTOS = [
  { valor: 'mias', rotulo: 'Las que tú escribas' },
  { valor: '1', rotulo: 'Dieciséis seguidas' },
  { valor: '512', rotulo: 'Dieciséis, una cada 2 MiB' },
  { valor: String(512 ** 2), rotulo: 'Dieciséis, una cada GiB' },
] as const;

const escritas = ({ guion }: Configuracion): readonly number[] =>
  guion.flatMap((orden) => (orden.tipo === 'poner' ? [orden.pagina] : []));

/** Cuál de los repartos hechos es, si es alguno. */
function repartoDe(configuracion: Configuracion): string {
  const paginas = escritas(configuracion).join();
  const salto = SALTOS.find((uno) => escritas({ guion: enFila(uno) }).join() === paginas);
  return salto === undefined ? 'mias' : String(salto);
}

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'reparto',
    rotulo: 'Qué páginas entran',
    ayuda: 'Cada reparto es una historia nueva. En la lista de abajo puedes cambiar las direcciones.',
    opciones: REPARTOS,
    leer: repartoDe,
    poner: (configuracion, valor) => {
      const salto = SALTOS.find((uno) => String(uno) === valor);
      return salto === undefined ? configuracion : { guion: enFila(salto) };
    },
  },
  {
    clase: 'texto',
    id: 'direcciones',
    rotulo: 'Sus direcciones',
    ayuda: 'En hexadecimal y separadas por comas. Vale cualquier dirección de la página.',
    renglones: 2,
    leer: (configuracion) => escritas(configuracion).map(hexadecimal).join(', '),
    poner: (_, valor) => {
      const paginas = leerDirecciones(valor);
      if ('error' in paginas) return paginas;
      return { guion: paginas.map((pagina): Orden => ({ tipo: 'poner', pagina })) };
    },
  },
];
