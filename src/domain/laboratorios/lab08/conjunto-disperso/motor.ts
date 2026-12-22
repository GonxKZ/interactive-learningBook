/** El motor de la mesa `lab08/conjunto-disperso`. */
import { crearMotor, enReposo } from '../comun/taller.ts';
import type { MotorDeTaller } from '../comun/taller.ts';
import { anatomia, repartidos, sigueVivo } from './anatomia.ts';
import { estructura } from './estructura.ts';
import { VACIA, casillaIdeal, elementos, leer } from './modelo.ts';
import type { EstadoDelConjunto, Operacion } from './modelo.ts';
import { handleAbre } from './planes.ts';
import type { Paso, Resultado } from './planes.ts';
import { relato } from './relato.ts';
import type { Configuracion, Estado } from './tipos.ts';

/** Cada elemento de `denso` tiene en `disperso` el índice de su casilla. */
function seSenalan({ datos }: Estado): boolean {
  if (datos.configuracion.estructura !== 'disperso') return true;
  return elementos(datos).every((valor, indice) => leer(datos, 'disperso', valor) === indice);
}

/** Desde la casilla de su hash se llega a cada valor sin pasar por una vacía. */
function seEncuentran({ datos }: Estado): boolean {
  const { estructura: cual, casillas } = datos.configuracion;
  if (cual !== 'hash') return true;
  return elementos(datos).every((valor) => {
    let casilla = casillaIdeal(valor, casillas);
    for (let vuelta = 0; vuelta < casillas; vuelta += 1) {
      const contenido = leer(datos, 'casillas', casilla);
      if (contenido === valor) return true;
      if (contenido === VACIA) return false;
      casilla = (casilla + 1) % casillas;
    }
    return false;
  });
}

/** `n` cuenta los elementos que hay, y ninguno está repetido. */
function sinRepetir({ datos }: Estado): boolean {
  const lista = elementos(datos);
  const cuenta = datos.configuracion.estructura === 'bits' || datos.memoria.n === lista.length;
  return cuenta && new Set(lista).size === lista.length;
}

const cuantosRepartidos = (estado: Estado, ranura: number): number =>
  repartidos(estado).filter((handle) => handle.ranura === ranura).length;

/** Si cada handle de cada ranura tuvo una generación distinta: con `b` bits caben 2 elevado a `b`. */
const lasGeneracionesAlcanzan = (estado: Estado): boolean =>
  repartidos(estado).every(
    ({ ranura }) => cuantosRepartidos(estado, ranura) <= 2 ** estado.datos.configuracion.generacion,
  );

const ultimaLimpieza = ({ terminadas }: Estado) => {
  const ultima = terminadas.at(-1);
  return ultima?.operacion.tipo === 'quitar-pares' && ultima.resultado.tipo === 'sin-pares'
    ? { sentido: ultima.operacion.sentido, escapados: ultima.resultado.escapados }
    : null;
};

export const motor: MotorDeTaller<Configuracion, EstadoDelConjunto, Operacion, Paso, Resultado> = crearMotor({
  id: 'lab08/conjunto-disperso',
  estructura,
  relato,
  anatomia,
  invariantes: [
    { nombre: 'cada elemento de denso y su casilla de disperso se señalan', seCumple: enReposo(seSenalan) },
    { nombre: 'la tabla hash encuentra todo lo que guarda', seCumple: enReposo(seEncuentran) },
    { nombre: 'n cuenta los elementos y ninguno está repetido', seCumple: enReposo(sinRepetir) },
    {
      nombre: 'el handle de un objeto destruido no abre ninguno',
      seCumple: enReposo((estado) =>
        repartidos(estado).every(
          (handle, orden) => sigueVivo(estado, orden) || !handleAbre(estado.datos, handle),
        ),
      ),
      exigible: lasGeneracionesAlcanzan,
    },
    {
      nombre: 'después de quitar los pares no queda ninguno',
      seCumple: (estado) => (ultimaLimpieza(estado)?.escapados ?? []).length === 0,
      exigible: (estado) => ultimaLimpieza(estado)?.sentido !== 'adelante',
    },
  ],
});
