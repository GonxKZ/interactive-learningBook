import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuentaDe } from './estado.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const lineasDe = ({ estado }: { readonly estado: Estado }): number => cuentaDe(estado).lineas;
const util = ({ estado }: { readonly estado: Estado }): number => {
  const { usados, traidos } = cuentaDe(estado);
  return traidos === 0 ? 0 : Math.round((100 * usados) / traidos);
};

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'mover',
    titulo: 'Mover las treinta y dos',
    invitacion:
      'A un lado cada partícula está entera. Al otro, lo que hace falta para moverla se ha puesto aparte. Mira qué líneas se encienden y cuánto se usa de cada una.',
    configuracion: { disposicion: 'juntas', recorrido: 'mover' },
    comparar: {
      rotulos: ['Enteras', 'Lo de mover, aparte'],
      configuracion: { disposicion: 'calientes', recorrido: 'mover' },
    },
    horizonte: 32,
    fotogramas: [1, 4, 16, 32],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuántas líneas menos se traen con lo de mover aparte?',
      opciones: ['Las mismas', 'La mitad', 'Cuatro veces menos'],
      correcta: ([enteras, aparte]) => {
        const veces = lineasDe(enteras) / Math.max(lineasDe(aparte), 1);
        if (veces >= 4) return 2;
        return veces >= 2 ? 1 : 0;
      },
      explicacion: ([enteras, aparte]) =>
        `Enteras se traen ${lineasDe(enteras)} líneas y se usa el ${util(enteras)} % de lo que llega. Con lo de mover aparte son ${lineasDe(aparte)} y se usa el ${util(aparte)} %. Los accesos son los mismos.`,
    },
  },
  {
    id: 'una-suelta',
    titulo: 'Mover una sola',
    invitacion:
      'Esta vez solo se mueve la 21. A un lado cada campo está en su columna y al otro van los cuatro juntos.',
    configuracion: { disposicion: 'columnas', recorrido: 'una-suelta' },
    comparar: {
      rotulos: ['En columnas', 'Los cuatro juntos'],
      configuracion: { disposicion: 'calientes', recorrido: 'una-suelta' },
    },
    horizonte: 1,
    fotogramas: [0, 1],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuál de las dos trae más líneas para mover una partícula?',
      opciones: ['Las columnas', 'La que tiene los cuatro juntos', 'Traen las mismas'],
      correcta: ([columnas, juntos]) => {
        const diferencia = lineasDe(columnas) - lineasDe(juntos);
        if (diferencia === 0) return 2;
        return diferencia > 0 ? 0 : 1;
      },
      explicacion: ([columnas, juntos]) =>
        `En columnas, ${lineasDe(columnas)}. Con los cuatro juntos, ${lineasDe(juntos)}. Cada campo de la 21 está en un array distinto, y de cada línea se usan cuatro bytes.`,
    },
  },
  {
    id: 'libre',
    titulo: 'A tu manera',
    invitacion:
      'Elige cómo se guardan y qué se hace con ellas. Busca un trabajo en el que gane cada una de las cuatro.',
    configuracion: { disposicion: 'bloques', recorrido: 'solo-la-x' },
    horizonte: 32,
    fotogramas: [0, 32],
  },
];
