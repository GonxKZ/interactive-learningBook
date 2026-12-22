import { describe, expect, it } from 'vitest';
import type { IdLamina } from '../compartido/identificadores.ts';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia, Pieza } from './anatomia.ts';
import { EXPLORACION_INICIAL, explorar, extremoVisible, legibles, vinculosALaVista } from './exploracion.ts';
import type { Exploracion, Gesto } from './exploracion.ts';
import type { Relacion, TipoDeRelacion } from './relacion.ts';

const pieza = (id: string, padre: string | null = null): Pieza => ({
  id,
  padre,
  nombre: id,
  categoria: 'ilustracion',
  queEs: 'q',
  porQue: 'p',
  sinElla: 's',
});
const vinculo = (tipo: TipoDeRelacion, desde: string, hacia: string, enLamina?: IdLamina): Relacion => ({
  tipo,
  desde,
  hacia,
  explicacion: 'e',
  ...(enLamina === undefined ? {} : { enLamina }),
});

const anatomia: Anatomia = {
  piezas: [
    pieza('nucleo'),
    pieza('frontal', 'nucleo'),
    pieza('prediccion', 'frontal'),
    pieza('cache-ops', 'frontal'),
    pieza('ejecucion', 'nucleo'),
    pieza('memoria', 'nucleo'),
    pieza('l1d', 'memoria'),
    pieza('tlb', 'memoria'),
    pieza('l2'),
  ],
  relaciones: [
    vinculo('controla', 'prediccion', 'cache-ops'),
    vinculo('alimenta', 'cache-ops', 'ejecucion'),
    vinculo('necesita', 'l1d', 'tlb'),
    vinculo('alimenta', 'l2', 'l1d'),
    vinculo('necesita', 'ejecucion', 'l1d'),
    vinculo('posee', 'memoria', 'l1d'),
    vinculo('copia', 'l1d', 'linea', 'lam-linea-de-cache'),
  ],
  recorridos: [
    {
      id: 'carga',
      titulo: 'Una carga',
      pasos: [
        { pieza: 'ejecucion', texto: 'pide' },
        { pieza: 'tlb', texto: 'traduce' },
        { pieza: 'l1d', texto: 'entrega' },
      ],
    },
  ],
};
const indice = indexarAnatomia(anatomia);

const tras = (...gestos: readonly Gesto[]): Exploracion =>
  gestos.reduce((estado, gesto) => explorar(estado, gesto, anatomia, indice), EXPLORACION_INICIAL);

describe('qué se ve', () => {
  it('al empezar, las piezas de primer nivel', () => {
    expect(legibles(EXPLORACION_INICIAL, indice)).toEqual(['nucleo', 'l2']);
  });

  it('elegir una pieza muestra el nivel en el que está', () => {
    const estado = tras({ tipo: 'elegir', pieza: 'l1d' });
    expect(estado.elegida).toBe('l1d');
    expect(estado.vista).toBe('memoria');
    expect(legibles(estado, indice)).toEqual(['l1d', 'tlb']);
  });

  it('elegir otra del mismo nivel no mueve la vista', () => {
    expect(tras({ tipo: 'abrir', pieza: 'nucleo' }, { tipo: 'elegir', pieza: 'memoria' }).vista).toBe(
      'nucleo',
    );
  });

  it('elegir la pieza abierta deja la vista donde está', () => {
    expect(tras({ tipo: 'abrir', pieza: 'memoria' }, { tipo: 'elegir', pieza: 'memoria' }).vista).toBe(
      'memoria',
    );
  });

  it('elegir una pieza que no existe no cambia nada', () => {
    const antes = tras({ tipo: 'abrir', pieza: 'memoria' });
    expect(explorar(antes, { tipo: 'elegir', pieza: 'fantasma' }, anatomia, indice)).toBe(antes);
  });

  it('dejar de elegir cierra la ficha sin mover la vista', () => {
    const estado = tras({ tipo: 'elegir', pieza: 'l1d' }, { tipo: 'elegir', pieza: null });
    expect(estado.elegida).toBeNull();
    expect(estado.vista).toBe('memoria');
  });
});

describe('abrir y salir', () => {
  it('abrir acerca la vista a las partes y deja elegida la pieza abierta', () => {
    const estado = tras({ tipo: 'abrir', pieza: 'nucleo' });
    expect(estado.vista).toBe('nucleo');
    expect(estado.elegida).toBe('nucleo');
    expect(legibles(estado, indice)).toEqual(['frontal', 'ejecucion', 'memoria']);
  });

  it('una pieza sin partes no se abre', () => {
    const antes = tras({ tipo: 'elegir', pieza: 'l1d' });
    expect(explorar(antes, { tipo: 'abrir', pieza: 'l1d' }, anatomia, indice)).toBe(antes);
  });

  it('salir vuelve al nivel de arriba con la pieza de la que se sale elegida', () => {
    const estado = tras({ tipo: 'elegir', pieza: 'l1d' }, { tipo: 'salir' });
    expect(estado.vista).toBe('nucleo');
    expect(estado.elegida).toBe('memoria');
    expect(tras({ tipo: 'abrir', pieza: 'nucleo' }, { tipo: 'salir' })).toMatchObject({
      vista: null,
      elegida: 'nucleo',
    });
  });

  it('desde el dibujo entero no se puede salir más', () => {
    expect(explorar(EXPLORACION_INICIAL, { tipo: 'salir' }, anatomia, indice)).toBe(EXPLORACION_INICIAL);
  });
});

describe('señalar', () => {
  it('señala y deja de señalar', () => {
    expect(tras({ tipo: 'senalar', pieza: 'nucleo' }).senalada).toBe('nucleo');
    expect(tras({ tipo: 'senalar', pieza: 'nucleo' }, { tipo: 'senalar', pieza: null }).senalada).toBeNull();
  });

  it('no señala lo que no existe', () => {
    expect(tras({ tipo: 'senalar', pieza: 'fantasma' }).senalada).toBeNull();
  });
});

describe('los vínculos que se dibujan', () => {
  it('van a la otra pieza si se ve, a lo que la contiene si está cerrada y al marco si queda fuera', () => {
    const vista = tras({ tipo: 'abrir', pieza: 'nucleo' }).vista;
    expect(extremoVisible('memoria', vista, indice)).toEqual({ tipo: 'pieza', id: 'memoria' });
    expect(extremoVisible('l1d', vista, indice)).toEqual({ tipo: 'dentro', id: 'memoria' });
    expect(extremoVisible('l2', vista, indice)).toEqual({ tipo: 'fuera' });
    expect(extremoVisible('nucleo', vista, indice)).toEqual({ tipo: 'marco' });
    expect(extremoVisible('fantasma', vista, indice)).toEqual({ tipo: 'fuera' });
  });

  it('son los de la pieza elegida, o la señalada si no hay elegida, sin los de otras láminas', () => {
    const estado = tras({ tipo: 'elegir', pieza: 'l1d' });
    expect(vinculosALaVista(estado, indice).map(({ vinculo, extremo }) => [vinculo.otra, extremo])).toEqual([
      ['tlb', { tipo: 'pieza', id: 'tlb' }],
      ['l2', { tipo: 'fuera' }],
      ['ejecucion', { tipo: 'fuera' }],
      ['memoria', { tipo: 'marco' }],
    ]);
    const senalando = tras(
      { tipo: 'abrir', pieza: 'memoria' },
      { tipo: 'elegir', pieza: null },
      {
        tipo: 'senalar',
        pieza: 'tlb',
      },
    );
    expect(vinculosALaVista(senalando, indice).map(({ vinculo }) => vinculo.otra)).toEqual(['l1d']);
  });

  it('sin nada elegido ni señalado no se dibuja ningún vínculo', () => {
    expect(vinculosALaVista(EXPLORACION_INICIAL, indice)).toEqual([]);
  });

  it('el filtro esconde los verbos que se apagan y vuelve a mostrarlos', () => {
    const sinAlimenta = tras(
      { tipo: 'elegir', pieza: 'l1d' },
      { tipo: 'mostrar', verbo: 'alimenta', visible: false },
    );
    expect(sinAlimenta.ocultos).toEqual(['alimenta']);
    expect(vinculosALaVista(sinAlimenta, indice).map(({ vinculo }) => vinculo.otra)).toEqual([
      'tlb',
      'ejecucion',
      'memoria',
    ]);
    const otraVez = explorar(
      sinAlimenta,
      { tipo: 'mostrar', verbo: 'alimenta', visible: true },
      anatomia,
      indice,
    );
    expect(otraVez.ocultos).toEqual([]);
    expect(explorar(otraVez, { tipo: 'mostrar', verbo: 'alimenta', visible: true }, anatomia, indice)).toBe(
      otraVez,
    );
  });
});

describe('quitar y reponer', () => {
  it('se quitan varias en orden y se reponen de una en una o todas', () => {
    const estado = tras(
      { tipo: 'quitar', pieza: 'tlb' },
      { tipo: 'quitar', pieza: 'l2' },
      { tipo: 'quitar', pieza: 'tlb' },
    );
    expect(estado.quitadas).toEqual(['tlb', 'l2']);
    expect(explorar(estado, { tipo: 'reponer', pieza: 'tlb' }, anatomia, indice).quitadas).toEqual(['l2']);
    expect(explorar(estado, { tipo: 'reponer', pieza: null }, anatomia, indice).quitadas).toEqual([]);
  });

  it('no se quita lo que no existe', () => {
    expect(tras({ tipo: 'quitar', pieza: 'fantasma' }).quitadas).toEqual([]);
  });
});

describe('recorridos', () => {
  it('empezar uno elige la pieza del primer paso y la muestra', () => {
    const estado = tras({ tipo: 'recorrer', recorrido: 'carga' });
    expect(estado.recorrido).toEqual({ id: 'carga', paso: 0 });
    expect(estado.elegida).toBe('ejecucion');
    expect(estado.vista).toBe('nucleo');
  });

  it('cada paso elige su pieza; no se pasa del primero ni del último', () => {
    expect(tras({ tipo: 'recorrer', recorrido: 'carga' }, { tipo: 'paso', paso: 1 })).toMatchObject({
      recorrido: { id: 'carga', paso: 1 },
      elegida: 'tlb',
      vista: 'memoria',
    });
    expect(tras({ tipo: 'recorrer', recorrido: 'carga' }, { tipo: 'paso', paso: 9 }).recorrido?.paso).toBe(2);
    expect(tras({ tipo: 'recorrer', recorrido: 'carga' }, { tipo: 'paso', paso: -3 }).recorrido?.paso).toBe(
      0,
    );
  });

  it('un paso sin recorrido empezado, o un recorrido que no existe, no hace nada', () => {
    expect(tras({ tipo: 'paso', paso: 1 })).toBe(EXPLORACION_INICIAL);
    expect(tras({ tipo: 'recorrer', recorrido: 'inventado' })).toBe(EXPLORACION_INICIAL);
  });

  it('terminar el recorrido deja la vista y la pieza donde estaban', () => {
    const estado = tras(
      { tipo: 'recorrer', recorrido: 'carga' },
      { tipo: 'paso', paso: 2 },
      {
        tipo: 'recorrer',
        recorrido: null,
      },
    );
    expect(estado).toMatchObject({ recorrido: null, elegida: 'l1d', vista: 'memoria' });
  });
});

describe('la cámara que mueve el lector', () => {
  const entrar = (pieza: string | null): Gesto => ({ tipo: 'entrar', pieza });

  it('cambia la vista y deja abierta la ficha que se está leyendo', () => {
    const estado = tras({ tipo: 'elegir', pieza: 'l2' }, entrar('nucleo'), entrar('memoria'));
    expect(estado).toMatchObject({ vista: 'memoria', elegida: 'l2' });
    expect(explorar(estado, entrar(null), anatomia, indice)).toMatchObject({ vista: null, elegida: 'l2' });
  });

  it('no cambia nada si ya se estaba ahí o si la pieza no tiene partes', () => {
    const estado = tras(entrar('memoria'));
    for (const pieza of ['memoria', 'l1d', 'fantasma']) {
      expect(explorar(estado, entrar(pieza), anatomia, indice)).toBe(estado);
    }
  });
});

describe('tocar una relación', () => {
  const tocar = (relacion: number | null): Gesto => ({ tipo: 'tocar-relacion', relacion });

  it('se recuerda hasta que se deja de tocar', () => {
    const estado = tras(tocar(0));
    expect(estado.relacion).toBe(0);
    expect(explorar(estado, tocar(null), anatomia, indice).relacion).toBeNull();
  });

  it('volver a tocarla, o tocar una que no existe, no cambia nada', () => {
    const estado = tras(tocar(1));
    for (const relacion of [1, -1, 7])
      expect(explorar(estado, tocar(relacion), anatomia, indice)).toBe(estado);
  });

  it.each<Gesto>([
    { tipo: 'elegir', pieza: 'l2' },
    { tipo: 'elegir', pieza: null },
    { tipo: 'abrir', pieza: 'nucleo' },
    { tipo: 'salir' },
  ])('se olvida al $tipo otra cosa', (gesto) => {
    expect(tras({ tipo: 'abrir', pieza: 'memoria' }, tocar(2), gesto).relacion).toBeNull();
  });
});

describe('señalar', () => {
  it('dos veces lo mismo no cambia nada: el puntero se mueve mucho por dentro de una pieza', () => {
    const estado = tras({ tipo: 'senalar', pieza: 'l2' });
    expect(explorar(estado, { tipo: 'senalar', pieza: 'l2' }, anatomia, indice)).toBe(estado);
  });
});
