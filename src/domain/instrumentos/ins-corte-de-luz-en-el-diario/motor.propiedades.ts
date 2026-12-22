import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { encender, escriturasDe, METODOS } from './disco.ts';
import type { Configuracion, IdEscritura } from './disco.ts';
import type { Accion } from './historia.ts';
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
  { weight: 1, arbitrary: configuracion.map((otra) => ({ tipo: 'empezar' as const, configuracion: otra })) },
);

probarAccionesDelLector(instrumento, accion);

test.prop([configuracion, fc.array(accion, { maxLength: 60 })])(
  'haga lo que haga el lector, el motor responde, lo cuenta y cumple lo que promete',
  (inicial, acciones) => {
    let estado = motor.iniciar(inicial);
    for (const una of acciones) {
      expect(motor.describir(una)).toMatch(/^[A-Z]/u);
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
      const porVer = [...motor.piezas(estado)];
      for (const id of porVer) {
        const viva = motor.examinar(estado, id);
        for (const parte of viva?.partes ?? []) expect(motor.examinar(estado, parte)?.padre).toBe(id);
      }
    }
  },
);

test.prop([configuracion, fc.array(fc.nat(), { maxLength: 9 })])(
  'repasar el diario dos veces da lo mismo que repasarlo una',
  (una, elecciones) => {
    let estado = motor.iniciar(una);
    for (const eleccion of elecciones) {
      const posibles = motor.alternativas(estado).filter(({ tipo }) => tipo === 'llega');
      const elegida = posibles[eleccion % Math.max(1, posibles.length)];
      if (elegida !== undefined) ({ estado } = motor.reducir(estado, elegida));
    }
    const primera = encender(una, estado.llegadas);
    // Si se vuelve a ir la luz durante el repaso, alguno de los bloques ya está en su sitio.
    const repetidas = escriturasDe(una)
      .map(({ id }) => id)
      .filter((id) => estado.llegadas.includes(id) || (primera.repaso === 'repetido' && id === 'inodo'));
    expect(encender(una, repetidas)).toEqual(primera);
  },
);

test.prop([configuracion.filter((una) => !cumpleSiempre(una))])(
  'si falta una de las condiciones, hay algún corte que lo estropea',
  (una) => {
    const vistos = new Map([['', motor.iniciar(una)]]);
    let malos = 0;
    for (const estado of vistos.values()) {
      const { estado: apagado } = motor.reducir(estado, { tipo: 'cortar' });
      const { estado: encendido } = motor.reducir(apagado, { tipo: 'encender' });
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
