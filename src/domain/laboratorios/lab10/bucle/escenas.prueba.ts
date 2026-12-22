import { describe, expect, it } from 'vitest';
import { claveDe } from '../../../../application/laboratorio/datos.ts';
import { responder } from '../../nucleo/historias.ts';
import { escenas } from './escenas.ts';
import type { Estado } from './estado.ts';
import { NIVELES } from './fisica.ts';
import { motor } from './motor.ts';

const escenaDe = (id: string) => {
  const escena = escenas.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return escena;
};
const responderA = (id: string) => {
  const escena = escenaDe(id);
  const respuesta = responder(motor, escena, { claveDe, maximo: 1000 });
  if (respuesta?.clase !== 'respondida') throw new Error(`«${id}» no se ha podido responder`);
  return { opcion: escena.prediccion?.opciones[respuesta.opcion], explicacion: respuesta.explicacion };
};
/** Juega entera la partida. La tecla se pulsa y el tirón llega cuando el reloj pasa de esos microsegundos. */
function jugar(inicial: Estado, pulsarEn: number, tironEn = Infinity): Estado {
  let estado = inicial;
  let [porPulsar, porTirar] = [true, true];
  while (motor.siguiente(estado) !== null) {
    if (porPulsar && estado.reloj >= pulsarEn) {
      porPulsar = false;
      estado = motor.reducir(estado, { tipo: 'pulsar' }).estado;
    }
    if (porTirar && estado.reloj >= tironEn) {
      porTirar = false;
      estado = motor.reducir(estado, { tipo: 'tiron', dura: 150_000 }).estado;
    }
    estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
  }
  return estado;
}
const llega = ({ actual }: Estado): boolean => actual.apoyado && actual.y === NIVELES.cornisa[0]?.alto;

describe('lo que sale en cada escena', () => {
  it.each([
    ['un-paso-por-fotograma', 'Bastante más lejos en la de 144 Hz', ['2,50 m', '6,00 m']],
    ['paso-variable', 'Solo en la de 60 Hz', ['1,53 m en la de 60 Hz', '1,47 m en la de 30']],
    ['el-tiron', 'Aparece al otro lado del muro', ['dura 166,7 ms', 'en 17 pasos de 10 ms']],
    ['el-ultimo-trozo', 'Casi: se separan unos milímetros', ['2,0 mm', '6,7 ms en una', '3,3 ms en la otra']],
    [
      'paso-fijo',
      'Unas veces uno y otras dos',
      ['1, 2, 2, 1, 2 y 2', '1,56 m', 'el paso 9 en una y en el 7'],
    ],
    [
      'entre-dos-pasos',
      'Un paso entero, siempre',
      ['siempre 50 ms por detrás', 'entre 0 ms y 50 ms', '4 veces'],
    ],
    [
      'no-da-tiempo',
      'Cada uno tarda más que el anterior',
      ['1, 2, 3, 5, 7, 10, 13 y 17 pasos', 'ninguno pasa de 5 pasos', 'marca 650 ms, ha vivido 460 ms'],
    ],
  ])('%s: %s', (id, opcion, dice) => {
    const respuesta = responderA(id);
    expect(respuesta.opcion).toBe(opcion);
    for (const trozo of dice) expect(respuesta.explicacion).toContain(trozo);
  });

  it('van del bucle más sencillo al que se deja entero al lector', () => {
    expect(escenas.map(({ id }) => id)).toEqual([
      'un-paso-por-fotograma',
      'paso-variable',
      'el-tiron',
      'el-ultimo-trozo',
      'paso-fijo',
      'entre-dos-pasos',
      'no-da-tiempo',
      'libre',
    ]);
  });
});

describe('la libre cumple lo que promete', () => {
  const inicial = motor.iniciar(escenaDe('libre').configuracion);
  const momentos = Array.from({ length: 40 }, (_, cual) => cual * 10_000);
  const buenos = momentos.filter((momento) => llega(jugar(inicial, momento)));

  it('hay momentos en los que el salto llega y otros en los que no', () => {
    expect(buenos.length).toBeGreaterThan(2);
    expect(buenos.length).toBeLessThan(momentos.length);
  });

  it('un tirón puede hacer perder un salto que llegaba, aunque el paso sea fijo', () => {
    const perdidos = buenos.filter((momento) =>
      momentos.some((tiron) => tiron < momento && !llega(jugar(inicial, momento, tiron))),
    );
    expect(perdidos.length).toBeGreaterThan(0);
  });
});
