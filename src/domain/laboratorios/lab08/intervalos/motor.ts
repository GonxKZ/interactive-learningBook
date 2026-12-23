/** El motor de la mesa `lab08/intervalos`. */
import { rango } from '../comun/numeros.ts';
import { crearMotor, enReposo } from '../comun/taller.ts';
import type { MotorDeTaller } from '../comun/taller.ts';
import { anatomia, valoresDe } from './anatomia.ts';
import { estructura } from './estructura.ts';
import type { Paso, Resultado } from './hechos.ts';
import {
  casillasDe,
  contenido,
  cuantosHay,
  cubre,
  despuesDe,
  pendienteEncima,
  sumar,
  sumasDe,
} from './modelo.ts';
import type { EstadoDeIntervalos, Operacion } from './modelo.ts';
import { relato } from './relato.ts';
import type { Configuracion, Estado } from './tipos.ts';

/** Repite las operaciones terminadas sobre una lista corriente y compara cada respuesta. */
function respondeBien({ datos, terminadas }: Estado): boolean {
  let valores = datos.forma.inicial;
  return terminadas.every(({ operacion, resultado }) => {
    valores = despuesDe(valores, operacion);
    return (
      resultado.tipo === 'anadido' ||
      resultado.valor === sumar(valores.slice(operacion.desde - 1, operacion.hasta))
    );
  });
}

/** Lo que guarda cada casilla, más lo que le deben las notas de encima, es lo que suman sus elementos. */
function cadaCasillaCuadra(estado: Estado): boolean {
  const { datos } = estado;
  const sumas = sumasDe(datos.forma, valoresDe(estado));
  return rango(0, casillasDe(datos.forma)).every((casilla) => {
    const suyos = cubre(datos.forma, casilla);
    const debe = suyos === null ? 0 : pendienteEncima(datos, casilla) * cuantosHay(suyos);
    return contenido(datos, casilla) + debe === sumas[casilla];
  });
}

export const motor: MotorDeTaller<Configuracion, EstadoDeIntervalos, Operacion, Paso, Resultado> = crearMotor(
  {
    id: 'lab08/intervalos',
    estructura,
    relato,
    anatomia,
    invariantes: [
      { nombre: 'cada respuesta es la suma de los elementos que se piden', seCumple: respondeBien },
      {
        nombre: 'cada casilla guarda la suma de sus elementos, contando las notas de encima',
        seCumple: enReposo(cadaCasillaCuadra),
      },
    ],
  },
);
