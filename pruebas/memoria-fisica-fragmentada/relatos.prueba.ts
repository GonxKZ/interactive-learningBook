/**
 * Lo que cuenta el instrumento, guardado tal como lo oye quien no ve el dibujo. Sirve para leer todos los
 * textos de corrido y para enterarse de cualquier cambio: si es a propósito, `pnpm pruebas -u`.
 */
import { describe, expect, it } from 'vitest';
import { mesaDeLaMemoriaFragmentada } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/instrumento.ts';
import { dibujarMarcos } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/memoria.ts';
import type {
  Accion,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/motor.ts';

const { motor, escenarios } = mesaDeLaMemoriaFragmentada;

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
  const lineas = [dibujarMarcos(estado.marcos)];
  for (const accion of acciones) {
    lineas.push(`— ${motor.describir(accion, estado)}`);
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    for (const suceso of sucesos) {
      const { texto, piezas = [] } = motor.narrar(suceso);
      lineas.push(`  ${texto} (${piezas.join(', ')})`);
    }
    estado = despues;
  }
  return [...lineas, dibujarMarcos(estado.marcos), '', ...piezasDe(estado), ''].join('\n');
}

describe('los relatos', () => {
  for (const { id, configuracion, comparar } of escenarios) {
    it(`la escena ${id}`, async () => {
      await expect(relatar(configuracion, configuracion.guion)).toMatchFileSnapshot(`relatos/${id}.txt`);
      if (comparar === undefined) return;
      const otra = comparar.configuracion;
      await expect(relatar(otra, otra.guion)).toMatchFileSnapshot(`relatos/${id}-la-otra.txt`);
    });
  }

  it('lo que puede hacer el lector, también a destiempo', async () => {
    const acciones: readonly Accion[] = [
      { tipo: 'mover' },
      { tipo: 'juntar', region: 0 },
      { tipo: 'cerrar-otro' },
      { tipo: 'cerrar-otro' },
      { tipo: 'tocar', region: 0, pagina: 3 },
      { tipo: 'tocar', region: 0, pagina: 3 },
      { tipo: 'soltar', region: 0, pagina: 3 },
      { tipo: 'soltar', region: 0, pagina: 3 },
      { tipo: 'colocar', marco: 3, que: 'otro' },
      { tipo: 'colocar', marco: 17, que: 'sistema' },
      { tipo: 'colocar', marco: 3, que: 'nada' },
      { tipo: 'colocar', marco: 3, que: 'nada' },
      { tipo: 'juntar', region: 0 },
      { tipo: 'colocar', marco: 16, que: 'otro' },
      { tipo: 'colocar', marco: 16, que: 'sistema' },
      { tipo: 'colocar', marco: 17, que: 'sistema' },
      { tipo: 'colocar', marco: 16, que: 'nada' },
      { tipo: 'colocar', marco: 16, que: 'nada' },
      { tipo: 'tocar', region: 9, pagina: 0 },
      { tipo: 'tocar', region: 1, pagina: 0 },
      { tipo: 'juntar', region: 1 },
      { tipo: 'elegir', politica: 'pequenas', compacta: false },
      { tipo: 'elegir', politica: 'pequenas', compacta: false },
      { tipo: 'elegir', politica: 'reservar', compacta: true },
    ];
    const configuracion: Configuracion = {
      memoria: `mm${'.'.repeat(14)} ${'.'.repeat(16)}`,
      regiones: 2,
      politica: 'enorme-al-tocar',
      compacta: true,
      guion: [],
    };
    await expect(relatar(configuracion, acciones)).toMatchFileSnapshot('relatos/acciones-del-lector.txt');
  });

  it('una reserva que se rompe y una memoria que se acaba', async () => {
    const tocar = (region: number, pagina: number): Accion => ({ tipo: 'tocar', region, pagina });
    const acciones = [
      tocar(0, 0),
      tocar(1, 0),
      ...Array.from({ length: 15 }, (_, pagina) => tocar(1, pagina + 1)),
    ];
    const configuracion: Configuracion = {
      memoria: '.'.repeat(16),
      regiones: 2,
      politica: 'reservar',
      compacta: false,
      guion: [],
    };
    await expect(relatar(configuracion, acciones)).toMatchFileSnapshot('relatos/se-acaba-la-memoria.txt');
  });

  it('juntar cuando antes hay que mover páginas, se consiga o no', async () => {
    const acciones: readonly Accion[] = [
      { tipo: 'tocar', region: 0, pagina: 0 },
      { tipo: 'tocar', region: 0, pagina: 1 },
      { tipo: 'juntar', region: 0 },
    ];
    const seConsigue: Configuracion = {
      memoria: `m.m............. ..mm............ f${'.'.repeat(15)}`,
      regiones: 1,
      politica: 'pequenas',
      compacta: true,
      guion: [],
    };
    const noSeConsigue = { ...seConsigue, memoria: 'f..m............ f..m............' };
    await expect(relatar(seConsigue, acciones)).toMatchFileSnapshot('relatos/juntar-moviendo.txt');
    await expect(relatar(noSeConsigue, acciones)).toMatchFileSnapshot('relatos/juntar-sin-exito.txt');
  });

  it('una reserva que se llena, se suelta y se deshace', async () => {
    const acciones: readonly Accion[] = [
      { tipo: 'tocar', region: 0, pagina: 0 },
      { tipo: 'tocar', region: 0, pagina: 1 },
      { tipo: 'colocar', marco: 5, que: 'otro' },
      { tipo: 'colocar', marco: 0, que: 'nada' },
      { tipo: 'soltar', region: 0, pagina: 1 },
      { tipo: 'soltar', region: 0, pagina: 0 },
      { tipo: 'tocar', region: 1, pagina: 0 },
    ];
    const configuracion: Configuracion = {
      memoria: `${'.'.repeat(16)} m${'.'.repeat(15)}`,
      regiones: 2,
      politica: 'reservar',
      compacta: false,
      guion: [],
    };
    await expect(relatar(configuracion, acciones)).toMatchFileSnapshot('relatos/deshacer-la-reserva.txt');
  });

  it('compactar mientras el proceso espera', async () => {
    const configuracion: Configuracion = {
      memoria: `m${'.'.repeat(15)} m${'.'.repeat(15)}`,
      regiones: 1,
      politica: 'reservar',
      compacta: true,
      guion: [],
    };
    await expect(relatar(configuracion, [{ tipo: 'tocar', region: 0, pagina: 0 }])).toMatchFileSnapshot(
      'relatos/compactar-esperando.txt',
    );
  });

  it('las explicaciones de cada pregunta', () => {
    const acabar = (configuracion: Configuracion): Estado =>
      configuracion.guion.reduce<Estado>(
        (estado, accion) => motor.reducir(estado, accion).estado,
        motor.iniciar(configuracion),
      );
    const explicaciones = escenarios.flatMap(({ configuracion, comparar, prediccion }) => {
      if (prediccion === undefined) return [];
      const primera = { estado: acabar(configuracion), terminada: true };
      const segunda = { estado: acabar(comparar?.configuracion ?? configuracion), terminada: true };
      if (prediccion.segun === 'las-dos-historias') {
        return [`${prediccion.correcta([primera, segunda])} · ${prediccion.explicacion([primera, segunda])}`];
      }
      return [`${prediccion.correcta([primera])} · ${prediccion.explicacion([primera])}`];
    });
    expect(explicaciones).toMatchInlineSnapshot(`
      [
        "1 · Reservando acaba con 19 marcos y 19 fallos. Con la enorme en el primer toque, con 32 marcos y 2 fallos. Lo reservado y sin tocar sigue siendo del sistema, que puede recuperarlo si le hace falta.",
        "2 · Con los huecos repartidos hay 16 fallos, uno por página, porque ningún bloque está libre entero. Con los huecos juntos basta con 1. Contar marcos libres no dice si cabe una página enorme.",
        "0 · Bastan 5. Lo que cuesta vaciar un bloque son las páginas que tiene dentro, y no su tamaño. Por eso compactar sale barato en una memoria casi vacía y muy caro en una casi llena.",
        "2 · Con una fija en cada bloque, después de 7 copias no queda ninguno entero, y la compactación ha trabajado para nada. Con las cuatro juntas bastaron 7 copias para dejar bloques enteros. Por eso Linux procura poner las páginas que no se mueven en los mismos bloques.",
      ]
    `);
  });
});
