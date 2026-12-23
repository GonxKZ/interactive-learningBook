/** El motor de la mesa `lab08/tablas`. */
import { rango } from '../comun/numeros.ts';
import { crearMotor, enReposo } from '../comun/taller.ts';
import type { MotorDeTaller } from '../comun/taller.ts';
import { anatomia } from './anatomia.ts';
import { estructura } from './estructura.ts';
import type { Paso, Resultado } from './hechos.ts';
import {
  CONTROL_VACIA,
  VACIA,
  claveEn,
  clavesDe,
  direccionDeCasilla,
  distancia,
  etiquetaDe,
  mirar,
  nodosDe,
} from './modelo.ts';
import type { EstadoDeTabla, Operacion } from './modelo.ts';
import { dondeSeEncuentra } from './planes.ts';
import { relato } from './relato.ts';
import type { Configuracion, Estado } from './tipos.ts';

interface Guardada {
  readonly clave: number;
  /** Su casilla o la dirección de su nodo. */
  readonly lugar: number;
}

function guardadas({ forma, memoria, cabecera: { tabla } }: EstadoDeTabla): readonly Guardada[] {
  return rango(0, tabla.capacidad).flatMap((sitio) => {
    if (forma.estrategia === 'listas')
      return nodosDe(memoria, tabla, sitio).map(({ clave, direccion }) => ({ clave, lugar: direccion }));
    const clave = claveEn(memoria, tabla, sitio);
    return clave === null ? [] : [{ clave, lugar: sitio }];
  });
}

/** Buscar cada clave lleva al sitio donde está. Falla si está fuera del camino o si está repetida. */
const seEncuentran = ({ datos }: Estado): boolean =>
  guardadas(datos).every(({ clave, lugar }) => dondeSeEncuentra(datos, clave) === lugar);

const cuentaBien = ({ datos }: Estado): boolean =>
  datos.cabecera.n === clavesDe(datos, datos.cabecera.tabla).length;

function lasEtiquetasSonSuyas({ datos }: Estado): boolean {
  const { forma, memoria, cabecera } = datos;
  const { control } = cabecera.tabla;
  if (control === null) return true;
  return guardadas(datos).every(
    ({ clave, lugar }) => mirar(memoria, control + lugar) === etiquetaDe(forma, clave),
  );
}

/** Sin una casilla vacía, buscar una clave que no está no acabaría nunca. */
function quedaUnaVacia({ datos }: Estado): boolean {
  const { forma, memoria, cabecera } = datos;
  const { tabla } = cabecera;
  if (forma.estrategia === 'listas') return true;
  return rango(0, tabla.capacidad).some((sitio) =>
    tabla.control === null
      ? mirar(memoria, direccionDeCasilla(tabla, sitio)) === VACIA
      : mirar(memoria, tabla.control + sitio) === CONTROL_VACIA,
  );
}

/** En Robin Hood, detrás de una clave no puede haber otra que esté más de una casilla más lejos. */
function nadieLeDebeElSitio({ datos }: Estado): boolean {
  const { forma, memoria, cabecera } = datos;
  const { tabla } = cabecera;
  if (forma.estrategia !== 'robin-hood') return true;
  return guardadas(datos).every(({ clave, lugar }) => {
    const lejos = distancia(forma, tabla, clave, lugar);
    if (lejos === 0) return true;
    const anterior = (lugar - 1 + tabla.capacidad) % tabla.capacidad;
    const vecina = claveEn(memoria, tabla, anterior);
    return vecina !== null && distancia(forma, tabla, vecina, anterior) >= lejos - 1;
  });
}

export const motor: MotorDeTaller<Configuracion, EstadoDeTabla, Operacion, Paso, Resultado> = crearMotor({
  id: 'lab08/tablas',
  estructura,
  relato,
  anatomia,
  invariantes: [
    {
      nombre: 'buscar una clave guardada lleva a donde está',
      seCumple: enReposo(seEncuentran),
      exigible: ({ datos }) => datos.forma.borrado !== 'a-lo-bruto',
    },
    { nombre: 'la tabla cuenta bien sus claves', seCumple: enReposo(cuentaBien) },
    {
      nombre: 'cada byte de control lleva la etiqueta de su clave',
      seCumple: enReposo(lasEtiquetasSonSuyas),
    },
    { nombre: 'siempre queda una casilla vacía donde parar', seCumple: enReposo(quedaUnaVacia) },
    {
      nombre: 'en Robin Hood nadie está más lejos de su sitio que quien podría cederle el suyo',
      seCumple: enReposo(nadieLeDebeElSitio),
    },
  ],
});
