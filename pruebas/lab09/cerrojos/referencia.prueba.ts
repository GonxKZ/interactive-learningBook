/** La mesa y la referencia contestan lo mismo de cada algoritmo, con las dos memorias. */
import { describe, expect, it } from 'vitest';
import * as mesa from '#dominio/laboratorios/lab09/cerrojos/algoritmos.ts';
import { buscar } from '#dominio/laboratorios/lab09/cerrojos/busqueda.ts';
import { iniciarMaquina } from '#dominio/laboratorios/lab09/cerrojos/maquina.ts';
import { esDeUnoEnUno, type Algoritmo } from '#dominio/laboratorios/lab09/cerrojos/programa.ts';
import * as referencia from './referencia.ts';

const PAREJAS: readonly (readonly [Algoritmo, referencia.Referencia])[] = [
  [mesa.comprobar, referencia.comprobar],
  [mesa.giratorio(3), referencia.giratorio],
  [mesa.banderas, referencia.banderas],
  [mesa.dekker(), referencia.dekker(true)],
  [mesa.dekker('acq_rel'), referencia.dekker(false)],
  [mesa.peterson(), referencia.peterson(true)],
  [mesa.peterson('acq_rel'), referencia.peterson(false)],
  [mesa.panaderia(2), referencia.panaderia(2, 3)],
  [mesa.panaderia(3), referencia.panaderia(3, 1)],
  [mesa.conTurno(3), referencia.conTurno],
  [mesa.mcs(3), referencia.mcs(3)],
  [mesa.mutexConFutex(3), referencia.mutexConFutex(3)],
  [mesa.esperarAviso(false), referencia.esperarAviso(false)],
  [mesa.esperarAviso(true), referencia.esperarAviso(true)],
  [mesa.dosCerrojos(false), referencia.dosCerrojos(false)],
  [mesa.dosCerrojos(true), referencia.dosCerrojos(true)],
  [mesa.filosofos(4, false), referencia.filosofos(4, false)],
  [mesa.filosofos(4, true), referencia.filosofos(4, true)],
];

describe.each(['en-orden', 'x86'] as const)('con la memoria %s', (memoria) => {
  it.each(PAREJAS.map(([algoritmo, suya]) => [algoritmo.nombre, algoritmo, suya] as const))(
    '%s',
    { timeout: 60_000 },
    (_, algoritmo, suya) => {
      const inicial = iniciarMaquina(algoritmo);
      const tabla = buscar(algoritmo, memoria);
      const respuesta = referencia.recorrer(suya, memoria === 'x86' ? referencia.CABEN : 0);
      expect(respuesta).not.toBeNull();
      expect(tabla?.faltan(inicial, 'atasco') !== null).toBe(respuesta?.seAtasca);
      if (esDeUnoEnUno(algoritmo)) {
        expect(tabla?.faltan(inicial, 'dos-dentro') !== null).toBe(respuesta?.entranDos);
      }
    },
  );
});
