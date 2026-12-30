/** Cómo se llama cada acción antes de hacerla. */
import { turnosDe } from './estado.ts';
import type { Estado, Turno } from './estado.ts';
import { elTipo, LO_QUE_PIDE, losArgumentos, NOMBRES } from './nombres.ts';
import type { Momento } from './reglas.ts';
import type { Accion } from './sucesos.ts';

const NADA = 'No queda nada que hacer';

function describirPaso({ lenguaje, momento }: Turno, { configuracion }: Estado): string {
  const { compilador, funcion } = NOMBRES[lenguaje];
  switch (momento) {
    case 'escribir':
      return 'Se escribe la función en los seis lenguajes';
    case 'compilar':
      return `${compilador} compila ${funcion}`;
    case 'usar':
      return `Se usa ${funcion} con ${elTipo(configuracion.tipo)}`;
    case 'ejecutar':
      return `Se ejecuta ${funcion}`;
  }
}

const EL_MOMENTO: Readonly<Record<Momento, string>> = {
  escribir: 'Se escribe la función en los seis lenguajes',
  compilar: 'La compilan todos los que faltan',
  usar: 'La usan todos los que faltan',
  ejecutar: 'La ejecutan todos los que faltan',
};

export function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'paso': {
      const [turno] = turnosDe(estado);
      return turno === undefined ? NADA : describirPaso(turno, estado);
    }
    case 'momento': {
      const [turno] = turnosDe(estado);
      return turno === undefined ? NADA : EL_MOMENTO[turno.momento];
    }
    case 'pedir':
      return `La función pide ${LO_QUE_PIDE[accion.pide]}`;
    case 'usar':
      return `Se usa con ${losArgumentos({ tipo: accion.con, empatan: accion.empatan })}`;
  }
}
