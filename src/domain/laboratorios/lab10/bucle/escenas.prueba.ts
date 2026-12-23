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
    ['un-paso-por-fotograma', 'Bastante más lejos en la de 144 Hz', ['2,50 m', '6,00 m', 'NES']],
    ['paso-variable', 'Solo en la de 60 Hz', ['1,53 m en la de 60 Hz', '1,47 m en la de 30']],
    ['el-tiron', 'Aparece al otro lado del muro', ['dura 166,7 ms', 'dan para 17 pasos de 10 ms']],
    ['el-ultimo-trozo', 'Casi: se separan unos milímetros', ['2,0 mm', '6,7 ms en una', '3,3 ms en la otra']],
    [
      'paso-fijo',
      'Unas veces uno y otras dos',
      ['1, 2, 2, 1, 2 y 2', '1,56 m', 'el paso 9 en una y en el 7'],
    ],
    [
      'entre-dos-pasos',
      'Un paso entero, siempre',
      ['Al leer el reloj, va siempre 50 ms por detrás', 'entre 0 ms y 50 ms', '4 veces', 'DOOM'],
    ],
    [
      'no-da-tiempo',
      'Cada uno tarda más que el anterior',
      [
        '1, 2, 3, 5, 7, 10, 13 y 17 pasos',
        'ninguno pasa de 5 pasos',
        'de los 583,3 ms que ha leído en el reloj ha tirado 116,7 ms',
      ],
    ],
    ['una-decima-de-mas', '30', ['16,6 ms', '16,8', 'da 4 pasos', 'De 60 imágenes por segundo se pasa a 30']],
  ])('%s: %s', (id, opcion, dice) => {
    const respuesta = responderA(id);
    expect(respuesta.opcion).toBe(opcion);
    for (const trozo of dice) expect(respuesta.explicacion).toContain(trozo);
  });

  it('la altura de los dos arcos se compara a la misma hora, y han saltado a la vez', () => {
    const { configuracion, comparar } = escenaDe('el-ultimo-trozo');
    const [una, otra] = [configuracion, comparar?.configuracion ?? configuracion].map((suya) => {
      const { leido, fotogramas } = jugar(motor.iniciar(suya), Infinity);
      const pasos = fotogramas.flatMap((uno) => uno.pasos);
      const antes = pasos.slice(
        0,
        pasos.findIndex(({ salta }) => salta),
      );
      return { leido, salto: antes.reduce((suma, { dt }) => suma + dt, 0) };
    });
    expect(una?.leido).toBeCloseTo(0.3667, 4);
    expect(otra?.leido).toBeCloseTo(una?.leido ?? 0, 12);
    expect(una?.salto).toBeCloseTo(0.0667, 4);
    expect(otra?.salto).toBeCloseTo(una?.salto ?? 0, 12);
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
      'una-decima-de-mas',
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
