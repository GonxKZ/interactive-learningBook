/**
 * Lo que cuenta el instrumento, guardado tal como lo oye quien no ve el dibujo. Sirve para leer todos los
 * textos de corrido y para enterarse de cualquier cambio: si es a propósito, `pnpm pruebas -u`.
 */
import { describe, expect, it } from 'vitest';
import { mesaDeQueNumeroMirar } from '#dominio/instrumentos/ins-que-numero-mirar/instrumento.ts';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-que-numero-mirar/motor.ts';

const { motor, escenarios } = mesaDeQueNumeroMirar;

/** Todas las piezas de un estado, con lo que dice cada una. */
function piezasDe(estado: Estado): readonly string[] {
  const lineas: string[] = [];
  const mirar = (id: string, sangria: string): void => {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) throw new Error(`Falta la pieza ${id}`);
    const cifras = (pieza.cifras ?? []).map(({ nombre, valor }) => `${nombre}: ${valor}`).join('; ');
    const relaciones = pieza.relaciones.map(
      ({ tipo, hacia, explicacion }) => `${tipo} ${hacia}: ${explicacion}`,
    );
    lineas.push(
      `${sangria}[${id}] ${pieza.nombre} · ${pieza.valor} · ${pieza.explicacion}${cifras === '' ? '' : ` · ${cifras}`}`,
      ...relaciones.map((relacion) => `${sangria}  → ${relacion}`),
    );
    for (const parte of pieza.partes) mirar(parte, `${sangria}  `);
  };
  for (const id of motor.piezas(estado)) mirar(id, '');
  return lineas;
}

function relatar(configuracion: Configuracion, acciones: readonly Accion[]): string {
  let estado = motor.iniciar(configuracion);
  const lineas = piezasDe(estado).slice(0, 1);
  for (const accion of acciones) {
    lineas.push(`— ${motor.describir(accion, estado)}`);
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    for (const suceso of sucesos) {
      const { texto, piezas = [] } = motor.narrar(suceso);
      lineas.push(`  ${texto} (${piezas.join(', ')})`);
    }
    estado = despues;
  }
  return [...lineas, '', ...piezasDe(estado), ''].join('\n');
}

const base: Configuracion = {
  total: 1024,
  sistema: 224,
  maximo: null,
  trozos: 2,
  propia: 4,
  copias: 2,
  cache: 100,
  guion: [],
};

describe('los relatos', () => {
  for (const { id, configuracion } of escenarios) {
    it(`la escena ${id}`, async () => {
      await expect(relatar(configuracion, configuracion.guion)).toMatchFileSnapshot(`relatos/${id}.txt`);
    });
  }

  it('lo que puede hacer el lector, también a destiempo', async () => {
    const acciones: readonly Accion[] = [
      { tipo: 'cerrar', proceso: 7 },
      { tipo: 'escribir', proceso: 7, trozo: 0 },
      { tipo: 'escribir', proceso: 1, trozo: 5 },
      { tipo: 'escribir', proceso: 1, trozo: 0 },
      { tipo: 'escribir', proceso: 1, trozo: 0 },
      { tipo: 'leer', mib: 0 },
      { tipo: 'leer', mib: 900 },
      { tipo: 'maximo', mib: null },
      { tipo: 'maximo', mib: 200 },
      { tipo: 'abrir' },
      { tipo: 'maximo', mib: 40 },
      { tipo: 'escribir', proceso: 2, trozo: 1 },
      { tipo: 'maximo', mib: 30 },
      { tipo: 'maximo', mib: null },
      { tipo: 'cerrar', proceso: 1 },
      { tipo: 'abrir' },
    ];
    await expect(relatar(base, acciones)).toMatchFileSnapshot('relatos/acciones-del-lector.txt');
  });

  it('las explicaciones de cada pregunta', () => {
    const acabar = (configuracion: Configuracion): Estado =>
      configuracion.guion.reduce<Estado>(
        (estado, accion) => motor.reducir(estado, accion).estado,
        motor.iniciar(configuracion),
      );
    const explicaciones = escenarios.flatMap(({ configuracion, prediccion }) => {
      if (prediccion?.segun !== 'esta-historia') return [];
      const final = { estado: acabar(configuracion), terminada: true };
      return [`${prediccion.correcta([final])} · ${prediccion.explicacion([final])}`];
    });
    expect(explicaciones).toMatchInlineSnapshot(`
      [
        "1 · Los tres primeros dejan 4 MiB cada uno, lo que era solo de esa copia. El último deja 104, porque ya nadie más ve la tabla. La memoria única lo decía cada vez, justo antes de cerrar.",
        "2 · Gastan 176. Los trozos de antes siguen ahí, porque las copias 1 y 4 los ven, y hay otros tres para la 2 y otros tres para la 3. La residente no se ha enterado y sigue en 104.",
        "1 · Caben 13. La tabla se paga una vez y quedan 156 MiB, que dan para 13 veces 12. Gastan 256, y la siguiente no arranca.",
        "0 · Arranca. La cuenta del grupo sigue en 256 MiB y los archivos han bajado a 144. Que un grupo esté en su máximo no quiere decir que sus programas no quepan. Hay que mirar de qué está lleno.",
      ]
    `);
  });
});
