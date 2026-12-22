import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { dibujanteDeMontaje, honduraDe, sinPiezas } from './dibujante.ts';
import type { EscenaPrestada } from './dibujante.ts';

const pieza = (id: string, padre: string | null): Pieza => ({
  id,
  padre,
  nombre: id,
  categoria: 'ilustracion',
  queEs: `Es ${id}`,
  porQue: 'Hacía falta',
});
const indice = indexarAnatomia({
  piezas: [
    pieza('modulo', null),
    pieza('chip', 'modulo'),
    pieza('banco', 'chip'),
    pieza('celda', 'banco'),
    pieza('condensador', 'celda'),
    pieza('tension', 'chip'),
  ],
  relaciones: [],
  recorridos: [],
});

const solido = (id: string): Solido => ({
  id,
  pieza: id,
  forma: 'caja',
  en: [0, 0, 0],
  mide: [1, 1, 1],
  material: 'silicio',
});
const pose = { mira: [0, 0, 0], distancia: 10, grados: 0, altura: 30 } as const;
const dentroDelBanco: Montaje = { metros: 1e-8, pose, solidos: [solido('condensador')] };
const montaje: Montaje = {
  metros: 1e-3,
  pose,
  solidos: [solido('modulo'), solido('chip'), solido('banco')],
  dentro: { pieza: 'banco', en: [0, 0, 0], montaje: dentroDelBanco },
};

function escenaDeMentira() {
  const hondura = { valor: 0, destino: 0 };
  const escena = {
    cajaDe: vi.fn<EscenaPrestada['cajaDe']>((cual) =>
      cual === 'chip' ? { x: 10, y: 20, width: 30, height: 40 } : null,
    ),
    piezaEn: vi.fn<EscenaPrestada['piezaEn']>((x) => (x > 0 ? { pieza: 'banco' } : null)),
    destacar: vi.fn<EscenaPrestada['destacar']>(),
    ir: vi.fn<EscenaPrestada['ir']>((mandos) => {
      hondura.destino = mandos.hondura ?? hondura.destino;
    }),
    fijar: vi.fn<EscenaPrestada['fijar']>((mandos) => {
      hondura.valor = mandos.hondura;
      hondura.destino = mandos.hondura;
    }),
    mando: () => ({ ...hondura }),
    poner: vi.fn<EscenaPrestada['poner']>(),
    retirar: vi.fn<EscenaPrestada['retirar']>(),
  };
  return { escena, hondura };
}

describe('honduraDe', () => {
  it('en lo que tiene interior se entra, y lo demás se mira desde su nivel', () => {
    expect(honduraDe(null, montaje, indice)).toBe(0);
    expect(honduraDe('chip', montaje, indice)).toBe(0);
    expect(honduraDe('banco', montaje, indice)).toBe(1);
    expect(honduraDe('condensador', montaje, indice)).toBe(1);
  });

  it('lo que no tiene cuerpo se mira donde está la pieza que lo contiene', () => {
    expect(honduraDe('celda', montaje, indice)).toBe(1);
    expect(honduraDe('tension', montaje, indice)).toBe(0);
    expect(honduraDe('no-existe', montaje, indice)).toBe(0);
  });
});

describe('sinPiezas', () => {
  it('quita la pieza de todos los niveles y deja los demás sólidos como estaban', () => {
    const queda = sinPiezas(montaje, new Set(['chip', 'condensador']));
    expect(niveles(queda).map(({ solidos }) => solidos.map(({ id }) => id))).toEqual([
      ['modulo', 'banco'],
      [],
    ]);
    expect(queda.solidos[0]).toBe(montaje.solidos[0]);
    expect(sinPiezas(montaje, new Set())).toBe(montaje);
  });
});

describe('dibujanteDeMontaje', () => {
  let fotogramas: (() => void)[] = [];
  beforeEach(() => {
    fotogramas = [];
    vi.stubGlobal('requestAnimationFrame', (hacer: () => void) => fotogramas.push(hacer));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('dice qué hay en un punto, de la más honda a la que contiene a todas', () => {
    const { escena } = escenaDeMentira();
    const dibujante = dibujanteDeMontaje(escena, () => montaje, indice);
    expect(dibujante.piezasEn({ x: 5, y: 5 })).toEqual(['banco', 'chip', 'modulo']);
    expect(dibujante.piezasEn({ x: -5, y: 5 })).toEqual([]);
    expect(dibujante.cajaDe('chip')).toEqual({ x: 10, y: 20, ancho: 30, alto: 40 });
    expect(dibujante.seLee('chip')).toBe(true);
    expect(dibujante.seLee('banco')).toBe(false);
  });

  it('destaca el foco con sus vecinas, y sin foco no apaga nada', () => {
    const { escena } = escenaDeMentira();
    const dibujante = dibujanteDeMontaje(escena, () => montaje, indice);
    dibujante.mostrar({ foco: 'chip', vecinas: new Set(['banco']), quitadas: new Set() });
    expect(escena.destacar).toHaveBeenLastCalledWith(['chip', 'banco']);
    expect(escena.ir).toHaveBeenLastCalledWith({ foco: 1 });
    dibujante.mostrar({ foco: null, vecinas: new Set(), quitadas: new Set() });
    expect(escena.destacar).toHaveBeenLastCalledWith([]);
    expect(escena.ir).toHaveBeenLastCalledWith({ foco: 0 });
    expect(escena.poner).not.toHaveBeenCalled();
  });

  it('solo vuelve a poner el montaje cuando cambia lo que se ha quitado', () => {
    const { escena } = escenaDeMentira();
    const dibujante = dibujanteDeMontaje(escena, () => montaje, indice);
    const sinChip = { foco: null, vecinas: new Set<string>(), quitadas: new Set(['chip']) };
    dibujante.mostrar(sinChip);
    dibujante.mostrar(sinChip);
    expect(escena.poner).toHaveBeenCalledTimes(1);
    dibujante.mostrar({ ...sinChip, quitadas: new Set() });
    expect(escena.poner).toHaveBeenLastCalledWith(montaje);
  });

  it('avisa al llegar a la pieza, no antes', async () => {
    const { escena, hondura } = escenaDeMentira();
    const dibujante = dibujanteDeMontaje(escena, () => montaje, indice);
    const llegada = vi.fn<() => void>();
    const viaje = dibujante.mirar('banco', 'viajando').then(llegada);
    await Promise.resolve();
    expect(llegada).not.toHaveBeenCalled();
    hondura.valor = 1;
    for (const hacer of fotogramas.splice(0)) hacer();
    await viaje;
    expect(llegada).toHaveBeenCalledTimes(1);
  });

  it('si se cambia de destino a mitad de camino, el primer viaje se da por acabado', async () => {
    const { escena } = escenaDeMentira();
    const dibujante = dibujanteDeMontaje(escena, () => montaje, indice);
    const primero = dibujante.mirar('banco', 'viajando');
    const segundo = dibujante.mirar(null, 'de-golpe');
    for (const hacer of fotogramas.splice(0)) hacer();
    await expect(Promise.all([primero, segundo])).resolves.toHaveLength(2);
    expect(escena.fijar).toHaveBeenCalledWith({ hondura: 0 });
  });

  it('al retirarse suelta la escena', () => {
    const { escena } = escenaDeMentira();
    dibujanteDeMontaje(escena, () => montaje, indice).retirar();
    expect(escena.retirar).toHaveBeenCalledTimes(1);
  });
});
