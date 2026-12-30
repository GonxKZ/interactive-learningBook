/** El motor de la mesa `lab08/arboles`. */
import { crearMotor, enReposo } from '../comun/taller.ts';
import type { MotorDeTaller } from '../comun/taller.ts';
import { anatomia } from './anatomia.ts';
import { estructura } from './estructura.ts';
import type { Paso, Resultado } from './hechos.ts';
import { clavesDe } from './modelo.ts';
import type { EstadoDelArbol, Operacion } from './modelo.ts';
import { dondeSeEncuentra } from './planes.ts';
import { cumpleLasReglasDelColor, estaBienLleno, nadiePisaANadie, salenEnOrden } from './reglas.ts';
import { relato } from './relato.ts';
import type { Configuracion, Estado } from './tipos.ts';

const deLosDatos =
  (seCumple: (datos: EstadoDelArbol) => boolean) =>
  ({ datos }: Estado): boolean =>
    seCumple(datos);

/** Buscar cada clave lleva a una dirección donde está ella. */
const seEncuentran = (datos: EstadoDelArbol): boolean =>
  clavesDe(datos).every((clave) => dondeSeEncuentra(datos, clave) !== null);

export const motor: MotorDeTaller<Configuracion, EstadoDelArbol, Operacion, Paso, Resultado> = crearMotor({
  id: 'lab08/arboles',
  estructura,
  relato,
  anatomia,
  invariantes: [
    { nombre: 'las claves salen en orden y están todas', seCumple: enReposo(deLosDatos(salenEnOrden)) },
    { nombre: 'buscar una clave guardada la encuentra', seCumple: enReposo(deLosDatos(seEncuentran)) },
    {
      nombre: 'no hay dos rojos seguidos y todos los caminos tienen los mismos negros',
      seCumple: enReposo(deLosDatos(cumpleLasReglasDelColor)),
    },
    {
      nombre:
        'ningún nodo del B-tree tiene menos claves de las debidas y todas las hojas están en el mismo piso',
      seCumple: enReposo(deLosDatos(estaBienLleno)),
    },
    { nombre: 'ningún nodo pisa los bytes de otro', seCumple: deLosDatos(nadiePisaANadie) },
  ],
});
