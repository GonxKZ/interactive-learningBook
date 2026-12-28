/** Lo que se puede cambiar antes de empezar: los dos números, la cuenta y el sistema. Los tipos se cambian en el dibujo. */
import { declarar, OPERACIONES } from '#dominio/instrumentos/ins-conversiones-aritmeticas/mezcla.ts';
import type { Operacion, Plataforma } from '#dominio/instrumentos/ins-conversiones-aritmeticas/mezcla.ts';
import { porQueNoVale } from '#dominio/instrumentos/ins-conversiones-aritmeticas/motor.ts';
import type { Configuracion, Nombre } from '#dominio/instrumentos/ins-conversiones-aritmeticas/motor.ts';
import { deTexto } from '#dominio/numeros/racional.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const elNumero = (nombre: Nombre): Ajuste<Configuracion> => ({
  id: nombre,
  rotulo: `Lo que se escribe en ${nombre}`,
  clase: 'texto',
  renglones: 1,
  leer: (configuracion) => configuracion[nombre].numero,
  poner: (configuracion, valor) => {
    const { tipo } = configuracion[nombre];
    const numero = deTexto(valor);
    if (numero === null) return { error: `En ${nombre} va un número, como −1 o 0,5.` };
    return declarar(tipo, numero, configuracion.plataforma) === null
      ? { error: porQueNoVale(tipo, numero).replaceAll('`', '') }
      : { ...configuracion, [nombre]: { tipo, numero: valor.trim() } };
  },
});

const SIGNOS: Readonly<Record<Operacion, string>> = {
  '<': 'a < b',
  '==': 'a == b',
  '+': 'a + b',
  '-': 'a − b',
  '*': 'a × b',
};
const SISTEMAS: Readonly<Record<Plataforma, string>> = { linux: 'Linux', windows: 'Windows' };

export const ajustes: readonly Ajuste<Configuracion>[] = [
  elNumero('a'),
  elNumero('b'),
  {
    id: 'operacion',
    rotulo: 'La cuenta',
    clase: 'elegir',
    opciones: OPERACIONES.map((operacion) => ({ valor: operacion, rotulo: SIGNOS[operacion] })),
    leer: ({ operacion }) => operacion,
    poner: (configuracion, valor) => ({
      ...configuracion,
      operacion: OPERACIONES.find((una) => una === valor) ?? configuracion.operacion,
    }),
  },
  {
    id: 'plataforma',
    rotulo: 'El sistema',
    ayuda: 'En Linux un long mide 64 bits, y en Windows, 32.',
    clase: 'elegir',
    opciones: Object.entries(SISTEMAS).map(([valor, rotulo]) => ({ valor, rotulo })),
    leer: ({ plataforma }) => plataforma,
    poner: (configuracion, valor) => ({
      ...configuracion,
      plataforma: valor === 'windows' ? 'windows' : 'linux',
    }),
  },
];
