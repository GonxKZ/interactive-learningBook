/** Expandir un paquete, una copia cada vez y empezando por los puntos de más adentro. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { analizar } from './analizar.ts';
import { escribir } from './arbol.ts';
import type { Nodo } from './arbol.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { darPaso } from './expandir.ts';
import type { Paso } from './expandir.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';
import { narrar } from './textos.ts';

const siguientePaso = ({ arbol, elementos, roto }: Estado): Paso | null =>
  roto ? null : darPaso(arbol, elementos);

function sucesoDe(
  { patron, con, copia, quedan, enPlegado, arbol }: Paso,
  elementos: readonly string[],
): Suceso {
  if (con !== null) {
    return { tipo: 'copia', patron, con, copia, quedan, enPlegado, primera: quedan === elementos.length - 1 };
  }
  return arbol === null ? { tipo: 'no-compila', patron } : { tipo: 'vacio', patron, enPlegado };
}

function iniciar({ texto, elementos }: Configuracion): Estado {
  const leido = analizar(texto);
  // Lo que no se entiende no llega hasta aquí: el campo en el que se escribe dice qué le pasa.
  const arbol: Nodo = 'arbol' in leido ? leido.arbol : { clase: 'nombre', nombre: texto };
  return { texto, elementos, arbol, hechas: 0, roto: false };
}

/** Todos los árboles por los que se pasa, del primero al último. */
export function recorrido(configuracion: Configuracion): readonly Nodo[] {
  const vistos = [iniciar(configuracion).arbol];
  for (
    let paso = darPaso(vistos[0] ?? iniciar(configuracion).arbol, configuracion.elementos);
    paso?.arbol != null;
    paso = darPaso(paso.arbol, configuracion.elementos)
  ) {
    vistos.push(paso.arbol);
  }
  return vistos;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-expansor-de-paquetes',
  iniciar,
  reducir: (estado) => {
    const paso = siguientePaso(estado);
    if (paso === null) return { estado, sucesos: [{ tipo: 'acabado' }] };
    return {
      estado: {
        ...estado,
        arbol: paso.arbol ?? estado.arbol,
        roto: paso.arbol === null,
        hechas: estado.hechas + 1,
      },
      sucesos: [sucesoDe(paso, estado.elementos)],
    };
  },
  siguiente: (estado) => (siguientePaso(estado) === null ? null : { tipo: 'repartir' }),
  describir: (_, estado) => {
    const paso = siguientePaso(estado);
    if (paso === null) return 'No queda nada que repartir';
    if (paso.con === null) return `Se mira \`${paso.patron}\` con el paquete vacío`;
    return paso.enPlegado ? `Se junta \`${paso.copia}\`` : `Se copia \`${paso.patron}\` con \`${paso.con}\``;
  },
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'lo que queda por el camino se puede volver a leer',
      seCumple: ({ arbol }) => {
        const escrito = escribir(arbol);
        return !escrito.includes('...') || 'arbol' in analizar(escrito);
      },
    },
    {
      nombre: 'un plegado compila',
      seCumple: ({ roto }) => !roto,
      // Con el paquete vacío y sin valor inicial, la norma no dice qué poner.
      exigible: ({ elementos }) => elementos.length > 0,
    },
  ],
};
