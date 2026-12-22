/** El contrato lo comprueba `pruebas/laboratorio`; aquí está lo que se lee en la mesa. */
import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import {
  guionDeEnsayos,
  guionDeMesa,
  guionDeOtrosFinales,
  guionDePiezas,
  idsQueSobran,
} from '../comun/_pruebas/guion.ts';
import { probarDeUnaVez } from '../comun/_pruebas/deUnaVez.ts';
import { mezclar } from '../comun/celdas.ts';
import { L1D_ZEN4 } from '../comun/geometria.ts';
import { lineasTocadas } from '../comun/memoria.ts';
import { ensayos } from './_pruebas/ensayos.ts';
import { estructura } from './estructura.ts';
import { mesaDeArboles } from './mesa.ts';
import { LINEA } from './modelo.ts';
import { planear } from './planes.ts';
import type { Configuracion, Escena } from './tipos.ts';

describe('lo que se lee en la mesa', () => {
  it('es lo que dice su guion', async () => {
    await expect(guionDeMesa(mesaDeArboles)).toMatchFileSnapshot('_pruebas/guion.txt');
  });

  it('cada pieza cuenta cómo está', async () => {
    await expect(guionDePiezas(mesaDeArboles)).toMatchFileSnapshot('_pruebas/piezas.txt');
  });

  it('las operaciones que no salen en ninguna escena también se cuentan', async () => {
    await expect(guionDeEnsayos(mesaDeArboles, ensayos)).toMatchFileSnapshot('_pruebas/ensayos.txt');
  });

  it('las respuestas cambian si las historias acaban de otra manera', async () => {
    await expect(guionDeOtrosFinales(mesaDeArboles)).toMatchFileSnapshot('_pruebas/otros-finales.txt');
  });

  it('solo existen las piezas que se enseñan', () => {
    expect(idsQueSobran(mesaDeArboles)).toEqual([]);
  });
});

probarDeUnaVez(mesaDeArboles, [
  { tipo: 'poner', clave: 0 },
  { tipo: 'quitar', clave: 24 },
  { tipo: 'poner', clave: 24 },
  { tipo: 'quitar', clave: 6 },
  { tipo: 'recorrer', clave: 0 },
]);

describe('las respuestas que dependen de las líneas de caché', () => {
  // Un programa no elige a cuántos bytes del principio de una línea empieza lo que le da `malloc`.
  it.each(['veinte-preguntas', 'lo-mismo-con-menos-saltos', 'recien-hecho-y-envejecido'])(
    'en «%s» son las mismas empiece donde empiece el montón',
    (id) => {
      const { motor, escenarios } = mesaDeArboles;
      const escena = escenarios.find((una) => una.id === id);
      expect(escena?.comparar).toBeDefined();
      if (escena?.comparar === undefined) return;
      const { configuracion, comparar } = escena;
      const opciones = [0, 16, 32, 48].map((principio) => {
        const movida = {
          ...escena,
          configuracion: { ...configuracion, principio },
          comparar: { ...comparar, configuracion: { ...comparar.configuracion, principio } },
        };
        const respuesta = responder(motor, movida, { claveDe: () => '', maximo: 10_000 });
        return respuesta?.clase === 'respondida' ? respuesta.opcion : respuesta;
      });
      expect(new Set(opciones).size).toBe(1);
      expect(opciones[0]).toEqual(expect.any(Number));
    },
  );
});

it('un árbol envejecido da los mismos saltos y toca las mismas líneas que uno recién hecho', () => {
  const { motor, escenarios } = mesaDeArboles;
  const escena = escenarios.find(({ id }) => id === 'recien-hecho-y-envejecido');
  const [nuevo, viejo] = [escena?.configuracion, escena?.comparar?.configuracion].map((configuracion) => {
    if (configuracion === undefined) return null;
    const { estado } = motor.reducir(motor.iniciar(configuracion), { tipo: 'terminar' });
    return {
      lineas: new Set(estado.medida.traza.map(({ direccion }) => Math.floor(direccion / 64))),
      cuentas: estado.terminadas[0]?.cuentas,
    };
  });
  expect(nuevo?.lineas).toEqual(viejo?.lineas);
  expect(nuevo?.cuentas?.saltos).toBe(viejo?.cuentas?.saltos);
  expect(nuevo?.cuentas?.saltos).toBe(2 * 31);
});

/** Las líneas y los saltos de unas búsquedas, de media. Cada una por su cuenta, con la caché vacía. */
function deMedia(configuracion: Configuracion, claves: readonly number[]): readonly [number, number] {
  const { datos } = estructura.montar(configuracion);
  const accesos = claves.map((clave) =>
    planear(datos, { tipo: 'buscar', clave }).pasos.flatMap((paso) => paso.accesos),
  );
  const entre = (total: number): number => total / claves.length;
  return [
    entre(accesos.reduce((suma, suyos) => suma + lineasTocadas(suyos, LINEA).length, 0)),
    entre(accesos.flat().filter(({ salto }) => salto).length),
  ];
}
const revolver = (claves: readonly number[], mezcla: number): readonly number[] =>
  [...claves].sort((una, otra) => mezclar(una * 64 + mezcla) - mezclar(otra * 64 + mezcla));
const laEscena = (id: string): Escena => {
  const escena = mesaDeArboles.escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay ninguna escena «${id}».`);
  return escena;
};

describe('lo que concluyen las escenas vale para algo más que sus claves', () => {
  it.each(['veinte-preguntas', 'lo-mismo-con-menos-saltos', 'arbol-b-frente-a-binario'])(
    'en «%s» las búsquedas cuestan lo que la media',
    (id) => {
      const { configuracion, comparar } = laEscena(id);
      for (const una of [configuracion, comparar?.configuracion ?? configuracion]) {
        const [lineas, saltos] = deMedia(
          una,
          una.programa.map(({ clave }) => clave),
        );
        const [deTodas, saltosDeTodas] = deMedia(una, una.inicial);
        expect(Math.abs(lineas - deTodas)).toBeLessThan(0.3);
        expect(Math.abs(saltos - saltosDeTodas)).toBeLessThan(0.3);
      }
    },
  );

  it('con mil claves revueltas el nodo de 512 bytes toca más líneas que el de 64, y en orden, menos', () => {
    const { configuracion, comparar } = laEscena('arbol-b-frente-a-binario');
    const mil = laEscena('veinte-preguntas').configuracion.inicial;
    const enOrden = [...mil].sort((una, otra) => una - otra);
    const lineas = (inicial: readonly number[]): readonly number[] =>
      [configuracion, comparar?.configuracion ?? configuracion].map(
        (una) => deMedia({ ...una, inicial }, mil)[0],
      );
    for (const inicial of [mil, revolver(mil, 1), revolver(mil, 2), revolver(mil, 3)]) {
      const [pequeno = 0, grande = 0] = lineas(inicial);
      expect(grande).toBeGreaterThan(pequeno);
    }
    const [pequeno = 0, grande = 0] = lineas(enOrden);
    expect(grande).toBeLessThan(pequeno);
  });

  it.each([20, 60, 200, 700, 1000])('con %i claves, el nodo grande da menos saltos', (cuantas) => {
    const { configuracion, comparar } = laEscena('arbol-b-frente-a-binario');
    const enOrden = Array.from({ length: cuantas }, (_, orden) => orden + 1);
    for (const inicial of [enOrden, revolver(enOrden, 1), revolver(enOrden, 2)]) {
      const [, conPequeno] = deMedia({ ...configuracion, inicial }, inicial);
      const [, conGrande] = deMedia({ ...(comparar?.configuracion ?? configuracion), inicial }, inicial);
      expect(conGrande).toBeLessThan(conPequeno);
    }
  });

  it('en «repintar-es-partir» los dos hacen lo mismo en orden contrario', () => {
    const { configuracion, comparar } = laEscena('repintar-es-partir');
    const [poner] = configuracion.programa;
    if (poner === undefined || comparar === undefined) throw new Error('La escena no pone ninguna clave.');
    const hechosDe = (una: Configuracion) =>
      planear(estructura.montar(una).datos, poner).pasos.map(({ hecho }) => hecho);
    const pintadas = hechosDe(configuracion).flatMap((hecho) =>
      hecho.tipo === 'repinta' ? [hecho.abuelo.clave] : [],
    );
    const subidas = hechosDe(comparar.configuracion).flatMap((hecho) =>
      hecho.tipo === 'parte' ? [hecho.sube] : [],
    );
    expect(pintadas).toEqual([60, 35]);
    expect(subidas).toEqual([35, 60]);
  });

  it('en una L1 de 32 KiB, treinta y dos claves fallan lo mismo en los dos árboles, y mil no', () => {
    const { configuracion, comparar } = laEscena('recien-hecho-y-envejecido');
    const enUnaL1 = (una: Configuracion, claves: number, recambios: number): number => {
      const { motor } = mesaDeArboles;
      const inicial = Array.from({ length: claves }, (_, orden) => orden + 1);
      const suya = { ...una, inicial, recambios, geometria: L1D_ZEN4 };
      return motor.reducir(motor.iniciar(suya), { tipo: 'terminar' }).estado.medida.fallos;
    };
    const viejo = comparar?.configuracion ?? configuracion;
    expect(enUnaL1(viejo, 32, viejo.recambios)).toBe(enUnaL1(configuracion, 32, 0));
    const razon = enUnaL1(viejo, 1000, 2000) / enUnaL1(configuracion, 1000, 0);
    expect(razon).toBeGreaterThan(1.25);
    expect(razon).toBeLessThan(1.35);
  });

  it('con las claves revueltas, un árbol recién hecho falla como el envejecido', () => {
    const { motor } = mesaDeArboles;
    const { configuracion, comparar } = laEscena('recien-hecho-y-envejecido');
    const fallos = (una: Configuracion): number =>
      motor.reducir(motor.iniciar(una), { tipo: 'terminar' }).estado.medida.fallos;
    const envejecido = fallos(comparar?.configuracion ?? configuracion);
    expect(fallos(configuracion)).toBeLessThan(0.7 * envejecido);
    for (let mezcla = 1; mezcla <= 8; mezcla += 1) {
      const revuelto = fallos({ ...configuracion, inicial: revolver(configuracion.inicial, mezcla) });
      expect(Math.abs(revuelto / envejecido - 1)).toBeLessThan(0.15);
    }
  });
});
