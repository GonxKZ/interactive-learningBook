/** Un recorrido por treinta y dos partículas, y las líneas que hay que traer según cómo estén guardadas. */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { LINEAS, lineaDe, lugares, particulasDe } from './disposicion.ts';
import { cuentaDe, partida, quedan, usadosDe } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { COMO, narrar, QUE } from './narracion.ts';
import type { Suceso } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';

export type { Accion, Configuracion, Estado } from './estado.ts';
export type { Suceso } from './narracion.ts';

type Paso = Transicion<Estado, Suceso>;

function seguir(estado: Estado): Paso {
  const { disposicion, recorrido, hechas, traidas, accesos } = estado;
  const particula = particulasDe(recorrido)[hechas];
  if (particula === undefined) return { estado, sucesos: [{ tipo: 'acabado' }] };
  const sitios = lugares(disposicion, recorrido, particula);
  const tocadas = [...new Set(sitios.map(lineaDe))];
  const nuevas = tocadas.filter((linea) => !traidas.includes(linea));
  return {
    estado: {
      ...estado,
      hechas: hechas + 1,
      traidas: [...traidas, ...nuevas],
      accesos: accesos + sitios.length,
    },
    sucesos: [{ tipo: 'tratada', recorrido, particula, nuevas, tocadas }],
  };
}

function reducir(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'seguir') return seguir(estado);
  const nuevo = partida({
    disposicion: accion.tipo === 'colocar' ? accion.disposicion : estado.disposicion,
    recorrido: accion.tipo === 'recorrer' ? accion.recorrido : estado.recorrido,
  });
  const { disposicion, recorrido } = nuevo;
  return { estado: nuevo, sucesos: [{ tipo: 'vuelta-a-empezar', disposicion, recorrido }] };
}

function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'seguir':
      return 'Tratar la partícula siguiente';
    case 'colocar':
      return `Guardarlas así: ${COMO[accion.disposicion]}`;
    case 'recorrer':
      return `Cambiar el trabajo: ${QUE[accion.recorrido]}`;
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-lineas-por-disposicion',
  iniciar: partida,
  reducir,
  siguiente: (estado) => (quedan(estado) > 0 ? { tipo: 'seguir' } : null),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'Ninguna línea viaja dos veces y todas existen',
      seCumple: ({ traidas }) =>
        new Set(traidas).size === traidas.length && traidas.every((linea) => linea >= 0 && linea < LINEAS),
    },
    {
      nombre: 'De cada línea traída se usa algo, y nunca más de lo que mide',
      seCumple: (estado) =>
        estado.traidas.every((linea) => {
          const usados = usadosDe(estado, linea);
          return usados > 0 && usados <= 64;
        }) && cuentaDe(estado).usados <= estado.accesos * 4,
    },
  ],
};
