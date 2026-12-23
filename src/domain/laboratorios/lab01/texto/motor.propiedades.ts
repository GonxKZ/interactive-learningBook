import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector, probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { CODIFICACIONES, codificar, existe, leerTodo } from './codigos.ts';
import type { AccionDeTexto, AlFallar, ConfiguracionDeTexto, EstadoDeTexto } from './estado.ts';
import { mesaDeTexto } from './mesa.ts';
import { motorDeTexto as motor } from './motor.ts';
import { puntosDe, textoLeido } from './programa.ts';

// Cada paso repasa todas las piezas. Con cien historias, en una máquina ocupada se acerca al tope de tiempo.
probarMesa(mesaDeTexto, { historias: 60 });

const codificacionArb = fc.constantFrom(...CODIFICACIONES);
const falloArb = fc.constantFrom<AlFallar>('sustituir', 'parar', 'sin-mirar');
const lineaArb = fc.integer({ min: -1, max: 5 });

/** Bytes que se parecen a UTF-8 lo bastante como para llegar a todos los rincones de quien lee. */
const byteArb = fc.oneof(
  fc.integer({ min: 0, max: 255 }),
  fc.constantFrom(0x41, 0x80, 0x9f, 0xa0, 0xbf, 0xc0, 0xc3, 0xe0, 0xe2, 0xed, 0xf0, 0xf4, 0xf5),
);
const bytesArb = fc.array(byteArb, { maxLength: 24 });
const puntoArb = fc.oneof(
  fc.integer({ min: 0, max: 0x7f }),
  fc.integer({ min: 0x80, max: 0x7ff }),
  fc.integer({ min: 0x800, max: 0xffff }),
  fc.integer({ min: 0x1_0000, max: 0x10_ffff }),
);
const textoArb = fc
  .array(puntoArb.filter(existe), { maxLength: 12 })
  .map((puntos) => String.fromCodePoint(...puntos));

const accionArb: fc.Arbitrary<AccionDeTexto> = fc.oneof(
  { weight: 5, arbitrary: fc.constant<AccionDeTexto>({ tipo: 'paso' }) },
  fc.constant<AccionDeTexto>({ tipo: 'terminar-linea' }),
  fc.constant<AccionDeTexto>({ tipo: 'reiniciar' }),
  fc.record({
    tipo: fc.constant<'escribir'>('escribir'),
    texto: fc.constantFrom('', 'año', '`*[x]*`', 'a'.repeat(33), '🏳️‍🌈', '\uD83D', '\u200B', 'ñ'),
  }),
  fc.record({
    tipo: fc.constant<'poner-bytes'>('poner-bytes'),
    texto: fc.constantFrom(
      '',
      'c3 b1',
      'c3b1',
      'f0 9f 98',
      'ed a0 bd',
      'f8 41',
      '1',
      'hola',
      '41'.repeat(129),
    ),
  }),
  fc.record({
    tipo: fc.constant<'cambiar-codificacion'>('cambiar-codificacion'),
    linea: lineaArb,
    codificacion: codificacionArb,
  }),
  fc.record({ tipo: fc.constant<'cambiar-fallo'>('cambiar-fallo'), linea: lineaArb, alFallar: falloArb }),
  fc.record({
    tipo: fc.constant<'cortar'>('cortar'),
    linea: lineaArb,
    desde: fc.integer({ min: -1, max: 9 }),
  }),
  fc.record({
    tipo: fc.constant<'alternar-bit'>('alternar-bit'),
    byte: fc.integer({ min: -1, max: 12 }),
    bit: fc.integer({ min: -1, max: 8 }),
  }),
);

probarAccionesDelLector(mesaDeTexto, accionArb, { historias: 60 });

function acabar(configuracion: ConfiguracionDeTexto): EstadoDeTexto {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
}

describe('escribir y leer', () => {
  test.prop([textoArb, fc.constantFrom('utf-8', 'utf-16-le')])(
    'lo que se escribe se lee igual, sin ningún error',
    (texto, codificacion) => {
      const final = acabar({
        entrada: { clase: 'texto', texto },
        lineas: [
          { clase: 'escribe', codificacion },
          { clase: 'lee', codificacion, alFallar: 'parar' },
        ],
      });
      expect(final.parada).toBeNull();
      expect(final.texto).toEqual(puntosDe(texto));
    },
  );

  test.prop([bytesArb, codificacionArb])(
    'byte a byte se lee lo mismo que de una vez, y cada letra leída se escribe con esos mismos bytes',
    (bytes, codificacion) => {
      const final = acabar({
        entrada: { clase: 'bytes', bytes },
        lineas: [{ clase: 'lee', codificacion, alFallar: 'sustituir' }],
      });
      const deUnaVez = leerTodo(bytes, codificacion);
      expect(final.leidos).toEqual(deUnaVez);
      expect(final.texto).toEqual(textoLeido(deUnaVez));
      for (const { punto, desde, hasta } of deUnaVez)
        if (punto !== null) expect(codificar(punto, codificacion)).toEqual(bytes.slice(desde, hasta));
    },
  );

  test.prop([textoArb, fc.nat({ max: 48 })])(
    'en UTF-8, se empiece donde se empiece, como mucho se pierde una letra',
    (texto, donde) => {
      const bytes = puntosDe(texto).flatMap((punto) => codificar(punto, 'utf-8') ?? []);
      const leidos = leerTodo(bytes.slice(donde), 'utf-8');
      const primera = leidos.findIndex(({ punto }) => punto !== null);
      const [rotos, buenos] = primera < 0 ? [leidos, []] : [leidos.slice(0, primera), leidos.slice(primera)];
      expect(rotos.length).toBeLessThanOrEqual(3);
      expect(rotos.every(({ motivo }) => motivo === 'continuacion-suelta')).toBe(true);
      const cola = buenos.map(({ punto }) => punto);
      expect(cola).toEqual(cola.length === 0 ? [] : puntosDe(texto).slice(-cola.length));
    },
  );
});
