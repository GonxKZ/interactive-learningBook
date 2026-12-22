import { describe, expect, it } from 'vitest';
import { mesaDeQueNumeroMirar } from '#dominio/instrumentos/ins-que-numero-mirar/instrumento.ts';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-que-numero-mirar/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { acciones, ajustes } from './ajustes.ts';
import { viajes } from './viajes.ts';

const { motor, escenarios } = mesaDeQueNumeroMirar;

function configuracionDe(id: string): Configuracion {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay escena «${id}»`);
  return escena.configuracion;
}

function dar(
  anterior: Estado,
  accion: Accion,
): { readonly estado: Estado; readonly viajan: readonly Viaje[] } {
  const { estado, sucesos } = motor.reducir(anterior, accion);
  return { estado, viajan: viajes({ sucesos, anterior, estado }) };
}

const escritos = (viajan: readonly Viaje[]): readonly string[] =>
  viajan.map(({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`);

describe('lo que viaja', () => {
  it('abrir una copia gasta lo que es solo suyo, y la primera, también la tabla', () => {
    const libre = motor.iniciar(configuracionDe('libre'));
    expect(escritos(dar(libre, { tipo: 'abrir' }).viajan)).toEqual(['maquina → proceso-2: 4 MiB']);
    const vacia = dar(libre, { tipo: 'cerrar', proceso: 1 });
    expect(escritos(vacia.viajan)).toEqual(['proceso-1 → maquina: 104 MiB']);
    expect(escritos(dar(vacia.estado, { tipo: 'abrir' }).viajan)).toEqual(['maquina → proceso-2: 104 MiB']);
  });

  it('escribir en lo compartido copia el trozo, y en lo suyo no mueve nada', () => {
    const antes = motor.iniciar(configuracionDe('escribir-lo-compartido'));
    const una = dar(antes, { tipo: 'escribir', proceso: 2, trozo: 0 });
    expect(escritos(una.viajan)).toEqual(['trozo-1 → trozo-11: 10 MiB']);
    expect(dar(una.estado, { tipo: 'escribir', proceso: 2, trozo: 0 }).viajan).toEqual([]);
  });

  it('si hace falta sitio, primero salen los archivos', () => {
    const antes = motor.iniciar(configuracionDe('el-grupo-esta-lleno'));
    const lleno = dar(dar(antes, { tipo: 'leer', mib: 100 }).estado, { tipo: 'leer', mib: 200 });
    expect(dar(lleno.estado, { tipo: 'abrir' }).viajan).toEqual([
      { desde: 'archivos', hacia: 'maquina', que: '4 MiB', tramo: [0, 0.5] },
      { desde: 'maquina', hacia: 'proceso-3', que: '4 MiB', tramo: [0.5, 1] },
    ]);
  });

  it('todo sale de una pieza que estaba y llega a una que está, haga lo que haga el lector', () => {
    for (const { configuracion } of escenarios) {
      let estado = motor.iniciar(configuracion);
      for (let paso = 0; paso < 24; paso += 1) {
        const posibles = acciones(estado);
        const accion = motor.siguiente(estado) ?? posibles[paso % posibles.length];
        if (accion === undefined) break;
        const dado = dar(estado, accion);
        for (const { desde, hacia } of dado.viajan) {
          expect(motor.examinar(estado, desde), desde).not.toBeNull();
          expect(motor.examinar(dado.estado, hacia), hacia).not.toBeNull();
        }
        ({ estado } = dado);
      }
    }
  });
});

describe('los ajustes', () => {
  const libre = configuracionDe('libre');

  it.each(
    ajustes.flatMap((ajuste) =>
      ajuste.clase === 'elegir' ? ajuste.opciones.map(({ valor }) => [ajuste, valor] as const) : [],
    ),
  )('$id: se lee lo que se pone, y la escena empieza cumpliendo lo suyo', (ajuste, valor) => {
    for (const otro of ajustes) {
      if (otro.clase !== 'elegir' || ajuste.clase !== 'elegir') continue;
      for (const { valor: suyo } of otro.opciones) {
        const puesta = ajuste.poner(otro.poner(libre, suyo), valor);
        expect(ajuste.leer(puesta)).toBe(valor);
        const estado = motor.iniciar(puesta);
        for (const { nombre, seCumple } of motor.invariantes) expect(seCumple(estado), nombre).toBe(true);
      }
    }
  });

  it('solo se ofrece lo que cambia algo', () => {
    const justo = motor.iniciar({ ...libre, maximo: 128, propia: 40, copias: 0 });
    expect(acciones(justo).map((accion) => motor.describir(accion, justo))).toEqual([
      'Un programa del grupo lee 100 MiB de archivos',
      'Se quita el máximo del grupo',
    ]);
    const dos = dar(motor.iniciar(libre), { tipo: 'abrir' }).estado;
    expect(acciones(dos).map((accion) => motor.describir(accion, dos))).toEqual([
      'Se abre otra copia del programa',
      'Se cierra la copia 2',
      'La copia 2 escribe en el trozo 1 de su tabla',
      'Un programa del grupo lee 100 MiB de archivos',
      'Se pone un máximo de 256 MiB al grupo',
    ]);
  });
});
