/** Lo que se puede cambiar en la escena libre antes de empezar. */
import { hex, leerDireccion } from '#dominio/laboratorios/lab03/comun/direcciones.ts';
import type { ConfiguracionDeTraduccion } from '#dominio/laboratorios/lab03/traduccion/tipos.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const entradas = (cuantas: number): string =>
  cuantas === 0 ? 'no hay' : cuantas === 1 ? 'una página' : `${cuantas} páginas`;

/** La primera dirección que se usa, que es la que se ve al abrir la escena. */
const primera = ({ guion }: ConfiguracionDeTraduccion): bigint => {
  const orden = guion.find((una) => una.tipo === 'acceder');
  return orden === undefined ? 0n : orden.direccion;
};

function conPrimera(
  configuracion: ConfiguracionDeTraduccion,
  escrita: string,
): ConfiguracionDeTraduccion | { readonly error: string } {
  const direccion = leerDireccion(escrita);
  if (direccion === null) return { error: 'Escribe un número en hexadecimal, como 0x555555558010.' };
  if (direccion === primera(configuracion)) return configuracion;
  const cual = configuracion.guion.findIndex(({ tipo }) => tipo === 'acceder');
  return {
    ...configuracion,
    guion: configuracion.guion.map((orden, lugar) => {
      if (lugar !== cual || orden.tipo !== 'acceder') return orden;
      // Ya no es la variable del programa, sino la dirección que ha escrito el lector.
      const { variable: _, ...resto } = orden;
      return { ...resto, direccion };
    }),
  };
}

export const ajustes: readonly Ajuste<ConfiguracionDeTraduccion>[] = [
  {
    clase: 'texto',
    id: 'direccion',
    rotulo: 'La primera dirección',
    ayuda: 'En hexadecimal, hasta 64 bits.',
    renglones: 1,
    leer: (configuracion) => hex(primera(configuracion)),
    poner: conPrimera,
  },
  {
    clase: 'numero',
    id: 'tlb-pequena',
    rotulo: 'Lo que cabe en la TLB pequeña',
    minimo: 0,
    maximo: 4,
    escribir: entradas,
    leer: ({ tlb1 }) => tlb1,
    poner: (configuracion, tlb1) => ({ ...configuracion, tlb1 }),
  },
  {
    clase: 'numero',
    id: 'tlb-grande',
    rotulo: 'Lo que cabe en la grande',
    minimo: 0,
    maximo: 8,
    escribir: entradas,
    leer: ({ tlb2 }) => tlb2,
    poner: (configuracion, tlb2) => ({ ...configuracion, tlb2 }),
  },
  {
    clase: 'activar',
    id: 'recuerda-tablas',
    rotulo: 'Recuerda por qué tablas ha pasado',
    ayuda: 'Con ellas, el recorrido siguiente puede empezar más abajo.',
    leer: ({ cacheDeNiveles }) => cacheDeNiveles > 0,
    poner: (configuracion, recuerda) => ({ ...configuracion, cacheDeNiveles: recuerda ? 4 : 0 }),
  },
  {
    clase: 'activar',
    id: 'con-numero',
    rotulo: 'Cada entrada lleva el número de su proceso',
    ayuda: 'Sin él, hay que vaciar la TLB cada vez que se cambia de proceso.',
    leer: ({ conIdentificador }) => conIdentificador,
    poner: (configuracion, conIdentificador) => ({ ...configuracion, conIdentificador }),
  },
  {
    clase: 'activar',
    id: 'avisar',
    rotulo: 'Al quitar una página, avisa a los demás núcleos',
    leer: ({ avisar }) => avisar,
    poner: (configuracion, avisar) => ({ ...configuracion, avisar }),
  },
];
