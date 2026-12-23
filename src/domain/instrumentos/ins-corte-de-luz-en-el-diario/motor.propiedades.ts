import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { encender, METODOS } from './disco.ts';
import type { Configuracion, IdEscritura } from './disco.ts';
import type { Accion, Estado } from './historia.ts';
import { cumpleSiempre, instrumento } from './instrumento.ts';

const { motor } = instrumento;

const configuracion: fc.Arbitrary<Configuracion> = fc.record({
  metodo: fc.constantFrom(...METODOS),
  esperaAntesDeConfirmar: fc.boolean(),
  esperaAntesDeSuSitio: fc.boolean(),
  conSuma: fc.boolean(),
});
const escritura = fc.constantFrom<IdEscritura>(
  'lista',
  'copia-mapa',
  'copia-inodo',
  'copia-datos',
  'confirmacion',
  'mapa',
  'inodo',
  'datos',
);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 12, arbitrary: escritura.map((id) => ({ tipo: 'llega' as const, escritura: id })) },
  { weight: 1, arbitrary: fc.constant({ tipo: 'cortar' as const }) },
  { weight: 1, arbitrary: fc.constant({ tipo: 'encender' as const }) },
  { weight: 2, arbitrary: fc.constant({ tipo: 'copiar' as const }) },
  { weight: 1, arbitrary: fc.constant({ tipo: 'mirar' as const }) },
  { weight: 1, arbitrary: configuracion.map((otra) => ({ tipo: 'empezar' as const, configuracion: otra })) },
);

probarAccionesDelLector(instrumento, accion);

test.prop([configuracion, fc.array(accion, { maxLength: 60 })])(
  'haga lo que haga el lector, el motor responde, lo cuenta y cumple lo que promete',
  (inicial, acciones) => {
    let estado = motor.iniciar(inicial);
    for (const una of acciones) {
      expect(motor.describir(una, estado)).toMatch(/^[A-Z]/u);
      const { estado: despues, sucesos } = motor.reducir(estado, una);
      expect(sucesos.length).toBeGreaterThan(0);
      for (const suceso of sucesos) {
        const { texto, piezas } = motor.narrar(suceso);
        expect(texto).toMatch(/^[A-ZÁÉÍÓÚ].*\.$/u);
        if (suceso.tipo !== 'no-procede') {
          for (const id of piezas) expect(motor.examinar(despues, id)?.id).toBe(id);
        }
      }
      estado = despues;
      for (const { nombre, seCumple } of motor.invariantes) expect(seCumple(estado), nombre).toBe(true);
      const porVer = [...motor.piezas()];
      for (const id of porVer) {
        const viva = motor.examinar(estado, id);
        for (const parte of viva?.partes ?? []) {
          expect(motor.examinar(estado, parte)?.padre).toBe(id);
          porVer.push(parte);
        }
        for (const { hacia } of viva?.relaciones ?? []) expect(motor.examinar(estado, hacia)?.id).toBe(hacia);
      }
    }
  },
);

/** Deja llegar unas cuantas escrituras, en el orden que salga. */
function dejandoLlegar(una: Configuracion, elecciones: readonly number[]): Estado {
  let estado = motor.iniciar(una);
  for (const eleccion of elecciones) {
    const posibles = motor.alternativas(estado).filter(({ tipo }) => tipo === 'llega');
    const elegida = posibles[eleccion % Math.max(1, posibles.length)];
    if (elegida !== undefined) ({ estado } = motor.reducir(estado, elegida));
  }
  return estado;
}

function hastaElFinal(partida: Estado): Estado {
  let estado = partida;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const elecciones = fc.array(fc.nat(), { maxLength: 9 });

test.prop([configuracion, elecciones])(
  'copiar bloque a bloque deja el disco que se había calculado',
  (una, orden) => {
    const llegado = dejandoLlegar(una, orden);
    const { fase } = hastaElFinal(motor.reducir(llegado, { tipo: 'cortar' }).estado);
    expect(fase).toMatchObject({ tipo: 'encendido', ...encender(una, llegado.llegadas) });
  },
);

test.prop([configuracion, elecciones, fc.array(fc.nat({ max: 3 }), { minLength: 1, maxLength: 5 })])(
  'aunque la luz se vaya varias veces durante el repaso, queda lo mismo',
  (una, orden, cortes) => {
    const { estado: apagado } = motor.reducir(dejandoLlegar(una, orden), { tipo: 'cortar' });
    let estado = apagado;
    for (const copias of cortes) {
      ({ estado } = motor.reducir(estado, { tipo: 'encender' }));
      for (let copia = 0; copia < copias; copia += 1)
        ({ estado } = motor.reducir(estado, { tipo: 'copiar' }));
      ({ estado } = motor.reducir(estado, { tipo: 'cortar' }));
    }
    expect(hastaElFinal(estado)).toEqual(hastaElFinal(apagado));
  },
);

test.prop([configuracion.filter((una) => !cumpleSiempre(una))])(
  'si falta una de las condiciones, hay algún corte que lo estropea',
  (una) => {
    const vistos = new Map([['', motor.iniciar(una)]]);
    let malos = 0;
    for (const estado of vistos.values()) {
      const { estado: apagado } = motor.reducir(estado, { tipo: 'cortar' });
      const encendido = hastaElFinal(apagado);
      if (encendido.fase.tipo === 'encendido') {
        const { nota, queja } = encendido.fase.dictamen;
        if (queja !== 'ninguna' || !['antigua', 'nueva'].includes(nota)) malos += 1;
      }
      for (const posible of motor.alternativas(estado)) {
        if (posible.tipo !== 'llega') continue;
        const { estado: siguiente } = motor.reducir(estado, posible);
        vistos.set(siguiente.llegadas.join(), siguiente);
      }
    }
    expect(malos).toBeGreaterThan(0);
  },
);
