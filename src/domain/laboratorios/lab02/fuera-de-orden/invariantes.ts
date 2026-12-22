/** Lo que el núcleo promete en cada ciclo, pase lo que pase dentro. */
import type { Invariante } from '../../nucleo/motor.ts';
import { crearMaquina, ejecutar } from '../comun/riscv/maquina.ts';
import { ocupacionDe, valoresRetirados } from './nucleo.ts';
import type { EstadoDeNucleo } from './tipos.ts';

const iguales = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Los registros retirados y la memoria son los de una máquina que ejecuta de una en una. */
function comoEnOrden(estado: EstadoDeNucleo): boolean {
  const { programa, configuracion, cuentas, parada, memoria } = estado;
  const referencia = ejecutar(programa, crearMaquina(programa, configuracion), cuentas.retiradas);
  const final = parada === null ? null : ejecutar(programa, referencia, 1).parada;
  return (
    referencia.retiradas === cuentas.retiradas &&
    iguales(
      [referencia.x, referencia.f, referencia.memoria, final],
      [valoresRetirados(estado, 'x'), valoresRetirados(estado, 'f'), memoria, parada],
    )
  );
}

/** Cada registro físico es de un nombre, de una instrucción que lo va a escribir, o está libre. */
function unSoloDueno({ mapaRetirado, libres, enVuelo, fisicos }: EstadoDeNucleo): boolean {
  return (['x', 'f'] as const).every((banco) => {
    const deEnVuelo = enVuelo.flatMap(({ destino }) =>
      destino?.registro.banco === banco ? [destino.fisico] : [],
    );
    const duenos = [...mapaRetirado[banco], ...libres[banco], ...deEnVuelo].toSorted((a, b) => a - b);
    return (
      duenos.length === fisicos[banco].length && duenos.every((fisico, posicion) => fisico === posicion)
    );
  });
}

/** El mapa de ahora es el retirado con los cambios de las que siguen dentro, en orden. */
function elMapaCuadra({ mapa, mapaRetirado, enVuelo }: EstadoDeNucleo): boolean {
  const deducido = { x: [...mapaRetirado.x], f: [...mapaRetirado.f] };
  for (const { destino } of enVuelo) {
    if (destino === null) continue;
    const { registro, fisico, anterior } = destino;
    if (deducido[registro.banco][registro.numero] !== anterior) return false;
    deducido[registro.banco][registro.numero] = fisico;
  }
  return iguales(deducido, mapa);
}

export const invariantes: readonly Invariante<EstadoDeNucleo>[] = [
  {
    nombre: 'lo retirado es lo mismo que si se hubiera ejecutado de una en una',
    seCumple: comoEnOrden,
  },
  { nombre: 'ningún registro físico tiene dos dueños, ni se pierde ninguno', seCumple: unSoloDueno },
  { nombre: 'cada nombre apunta al registro de la última que lo escribe', seCumple: elMapaCuadra },
  {
    nombre: 'se retira en el orden del programa',
    seCumple: ({ salidas, enVuelo }) => {
      const retiradas = salidas.filter(({ como }) => como === 'retirada').map(({ id }) => id);
      const enFila = [...retiradas, ...enVuelo.map(({ id }) => id)];
      return enFila.every((id, posicion) => id > (enFila[posicion - 1] ?? 0));
    },
  },
  {
    nombre: 'no hay más instrucciones dentro de las que caben',
    seCumple: ({ enVuelo, configuracion }) => {
      const ocupacion = ocupacionDe(enVuelo);
      return (
        ocupacion.bufer <= configuracion.bufer &&
        ocupacion.estaciones.x <= configuracion.estaciones.x &&
        ocupacion.estaciones.f <= configuracion.estaciones.f &&
        ocupacion.cargas <= configuracion.cargas &&
        ocupacion.almacenamientos <= configuracion.almacenamientos
      );
    },
  },
];
