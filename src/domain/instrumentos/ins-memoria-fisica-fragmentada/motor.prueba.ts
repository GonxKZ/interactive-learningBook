import { describe, expect, it } from 'vitest';
import { dibujarMarcos } from './memoria.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const LIBRE = '.'.repeat(16);
const LLENO = 'm'.repeat(16);
const base: Configuracion = {
  memoria: `${LIBRE} ${LIBRE} ${LIBRE}`,
  regiones: 2,
  politica: 'enorme-al-tocar',
  compacta: false,
  guion: [],
};

const tocar = (region: number, pagina: number): Accion => ({ tipo: 'tocar', region, pagina });
const tras = (configuracion: Partial<Configuracion>, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar({ ...base, ...configuracion }),
  );
const ultimoSuceso = (configuracion: Partial<Configuracion>, ...acciones: readonly Accion[]): unknown => {
  const antes = tras(configuracion, ...acciones.slice(0, -1));
  const accion = acciones.at(-1);
  return accion === undefined ? null : motor.reducir(antes, accion).sucesos[0];
};
const narracion = (configuracion: Partial<Configuracion>, ...acciones: readonly Accion[]): string => {
  const antes = tras(configuracion, ...acciones.slice(0, -1));
  return acciones
    .slice(-1)
    .flatMap((accion) => motor.reducir(antes, accion).sucesos)
    .map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
};
const todas = (region: number): readonly Accion[] =>
  Array.from({ length: 16 }, (_, pagina) => tocar(region, pagina));

describe('entregar la página enorme en el primer toque', () => {
  it('le da al proceso un bloque entero con un solo fallo', () => {
    const estado = tras({}, tocar(0, 5));
    expect(dibujarMarcos(estado.marcos)).toBe(`${'t'.repeat(16)} ${LIBRE} ${LIBRE}`);
    expect(estado).toMatchObject({
      fallos: 1,
      regiones: [{ forma: 'enorme', bloque: 0 }, { forma: 'vacia' }],
    });
  });

  it('las demás páginas del bloque ya no fallan', () => {
    expect(tras({}, ...todas(0)).fallos).toBe(1);
    expect(ultimoSuceso({}, tocar(0, 0), tocar(0, 1))).toMatchObject({ tipo: 'sin-fallo' });
  });

  it('apunta qué páginas ha tocado de verdad el proceso', () => {
    const [region] = tras({}, tocar(0, 5), tocar(0, 7)).regiones;
    expect(region?.tocadas).toEqual([5, 7]);
  });

  it('al estrenar una página que ya estaba, señala lo que cambia y nada más', () => {
    const [estrena, repite] = [
      ultimoSuceso({}, tocar(0, 0), tocar(0, 1)),
      ultimoSuceso({}, tocar(0, 0), tocar(0, 0)),
    ];
    expect(estrena).toMatchObject({ piezas: ['proceso', 'region-0', 'tuya-0-1'] });
    expect(repite).toMatchObject({ piezas: [] });
  });

  it('da páginas pequeñas si no hay ningún bloque entero', () => {
    const memoria = `${LLENO.slice(1)}. .${LLENO.slice(1)}`;
    const estado = tras({ memoria }, tocar(0, 0), tocar(0, 1));
    expect(estado).toMatchObject({ fallos: 2, regiones: [{ forma: 'pequenas', bloque: null }, {}] });
    expect(dibujarMarcos(estado.marcos)).toBe(`${LLENO.slice(1)}t t${LLENO.slice(1)}`);
  });

  it('no cambia de idea a mitad de una región que ya empezó con páginas pequeñas', () => {
    const memoria = `.${LLENO.slice(1)}`;
    const estado = tras({ memoria }, tocar(0, 0), { tipo: 'cerrar-otro' }, tocar(0, 1));
    expect(estado.regiones[0]).toMatchObject({ forma: 'pequenas' });
  });
});

describe('compactar dentro del propio fallo', () => {
  const memoria = `mm${'.'.repeat(14)} m${'.'.repeat(15)}`;

  it('mueve páginas hasta que queda un bloque y lo entrega', () => {
    const estado = tras({ memoria, compacta: true }, tocar(0, 0));
    expect(estado).toMatchObject({ copias: 2, fallos: 1, regiones: [{ forma: 'enorme', bloque: 0 }, {}] });
    expect(dibujarMarcos(estado.marcos)).toBe(`${'t'.repeat(16)} m${'.'.repeat(13)}mm`);
  });

  it('cuenta cuántas ha tenido que mover', () => {
    expect(ultimoSuceso({ memoria, compacta: true }, tocar(0, 0))).toMatchObject({
      tipo: 'pagina-enorme',
      movidas: 2,
    });
  });

  it('no lo intenta si solo se le permite mirar', () => {
    expect(tras({ memoria }, tocar(0, 0))).toMatchObject({
      copias: 0,
      regiones: [{ forma: 'pequenas' }, {}],
    });
  });

  it('si una página fija lo impide, ha movido páginas para nada y da una pequeña', () => {
    const conFijas = `fm${'.'.repeat(14)} f${'.'.repeat(15)}`;
    const estado = tras({ memoria: conFijas, compacta: true }, tocar(0, 0));
    expect(estado).toMatchObject({ copias: 1, regiones: [{ forma: 'pequenas' }, {}] });
  });
});

describe('reservar y promover', () => {
  const politica = 'reservar' as const;

  it('aparta un bloque, pero solo entrega el marco de la página tocada', () => {
    const estado = tras({ politica }, tocar(0, 3));
    expect(dibujarMarcos(estado.marcos)).toBe(`...t${'.'.repeat(12)} ${LIBRE} ${LIBRE}`);
    expect(estado.regiones[0]).toMatchObject({ forma: 'reservada', bloque: 0 });
  });

  it('al tocar la última página que faltaba las junta en una, sin copiar nada', () => {
    expect(tras({ politica }, ...todas(0).slice(1)).regiones[0]).toMatchObject({ forma: 'reservada' });
    const llena = tras({ politica }, ...todas(0));
    expect(llena).toMatchObject({ fallos: 16, copias: 0, regiones: [{ forma: 'enorme', bloque: 0 }, {}] });
    const casi = tras({ politica }, ...todas(0).slice(0, -1));
    expect(motor.reducir(casi, tocar(0, 15)).sucesos.map(({ tipo }) => tipo)).toEqual([
      'en-su-sitio',
      'promocion',
    ]);
  });

  it('cada región reserva un bloque distinto', () => {
    const estado = tras({ politica }, tocar(0, 0), tocar(1, 0));
    expect(estado.regiones.map(({ bloque }) => bloque)).toEqual([0, 1]);
  });

  it('sin bloques que reservar, reparte marcos sueltos', () => {
    const estado = tras({ politica, memoria: `.${LLENO.slice(1)}` }, tocar(0, 9));
    expect(estado.regiones[0]).toMatchObject({ forma: 'pequenas', bloque: null });
  });

  it('si no queda otro marco, rompe la reserva que lleva más tiempo sin crecer', () => {
    const memoria = `${LIBRE} ${LIBRE} ${LLENO}`;
    const estado = tras(
      { politica, memoria, regiones: 3 },
      tocar(1, 0),
      tocar(0, 0),
      tocar(1, 1),
      tocar(2, 0),
    );
    expect(estado.regiones).toMatchObject([
      { forma: 'pequenas', bloque: null },
      { forma: 'reservada' },
      { forma: 'pequenas' },
    ]);
  });
});

describe('solo páginas pequeñas', () => {
  it('da los marcos sueltos antes de empezar un bloque', () => {
    const estado = tras(
      { politica: 'pequenas', memoria: `mm.${LLENO.slice(3)} ${LIBRE}` },
      tocar(0, 8),
      tocar(0, 9),
    );
    expect(dibujarMarcos(estado.marcos)).toBe(`mmt${LLENO.slice(3)} t${LIBRE.slice(1)}`);
  });

  it('deja entero el bloque libre si hay otro empezado', () => {
    const memoria = `${LIBRE} m${LIBRE.slice(1)}`;
    const estado = tras({ politica: 'pequenas', memoria }, tocar(0, 0));
    expect(dibujarMarcos(estado.marcos)).toBe(`${LIBRE} mt${LIBRE.slice(2)}`);
    expect(motor.examinar(estado, 'bloque-0')?.valor).toBe('libre entero');
  });

  it('avisa cuando no queda ninguno, y nada cambia', () => {
    const lleno = { politica: 'pequenas', memoria: LLENO } as const;
    expect(ultimoSuceso(lleno, tocar(0, 0))).toMatchObject({ tipo: 'sin-memoria' });
    expect(tras(lleno, tocar(0, 0))).toEqual(tras(lleno));
  });
});

describe('juntar después lo que nació suelto', () => {
  it('copia las páginas que hay a un bloque libre y llena el resto', () => {
    const memoria = `mm${'.'.repeat(14)} ${LIBRE}`;
    const configuracion = { politica: 'pequenas', memoria } as const;
    const estado = tras(configuracion, tocar(0, 4), tocar(0, 5), { tipo: 'juntar', region: 0 });
    expect(dibujarMarcos(estado.marcos)).toBe(`mm${'.'.repeat(14)} ${'t'.repeat(16)}`);
    expect(estado).toMatchObject({
      copias: 2,
      fallos: 2,
      regiones: [{ forma: 'enorme', tocadas: [4, 5] }, {}],
    });
  });

  it('necesita que haya al menos una página y un bloque libre', () => {
    expect(ultimoSuceso({}, { tipo: 'juntar', region: 0 })).toMatchObject({ tipo: 'nada-que-juntar' });
    const sinBloque = { politica: 'pequenas', memoria: `.${LLENO.slice(1)}` } as const;
    expect(ultimoSuceso(sinBloque, tocar(0, 0), { tipo: 'juntar', region: 0 })).toMatchObject({
      tipo: 'sin-bloque',
    });
  });

  it('cuenta las que ha tenido que mover, además de las que copia al bloque', () => {
    const configuracion = {
      politica: 'pequenas',
      compacta: true,
      memoria: `m.m............. ..mm............ f${LIBRE.slice(1)}`,
    } as const;
    const acciones = [tocar(0, 0), { tipo: 'juntar', region: 0 }] as const;
    const estado = tras(configuracion, ...acciones);
    expect(estado).toMatchObject({ copias: 4, regiones: [{ forma: 'enorme' }, {}] });
    expect(ultimoSuceso(configuracion, ...acciones)).toMatchObject({
      tipo: 'junta',
      copiadas: 1,
      movidas: 3,
    });
    expect(narracion(configuracion, ...acciones)).toContain('mueve 3 páginas para dejar libre un bloque');
  });

  it('si mueve páginas y no consigue el bloque, no dice que todo sigue como estaba', () => {
    const configuracion = {
      politica: 'pequenas',
      compacta: true,
      memoria: `f..m............ f..m............`,
    } as const;
    const acciones = [tocar(0, 0), tocar(0, 1), { tipo: 'juntar', region: 0 }] as const;
    const antes = tras(configuracion, ...acciones.slice(0, -1));
    const despues = tras(configuracion, ...acciones);
    expect(despues.copias).toBeGreaterThan(0);
    expect(despues.marcos).not.toEqual(antes.marcos);
    expect(ultimoSuceso(configuracion, ...acciones)).toMatchObject({
      tipo: 'sin-bloque',
      movidas: despues.copias,
      suyas: 2,
    });
    const texto = narracion(configuracion, ...acciones);
    expect(texto).not.toContain('como está');
    expect(texto).toContain('2 de ellas han cambiado de marco');
  });

  it('sin compactar, no lograr el bloque deja la memoria como estaba', () => {
    const configuracion = { politica: 'pequenas', memoria: `f${LIBRE.slice(1)}` } as const;
    const acciones = [tocar(0, 0), { tipo: 'juntar', region: 0 }] as const;
    expect(ultimoSuceso(configuracion, ...acciones)).toMatchObject({ movidas: 0, suyas: 0, piezas: [] });
    expect(narracion(configuracion, ...acciones)).toContain('se queda como está');
  });

  it('no toca una región que ya es una página enorme', () => {
    expect(ultimoSuceso({}, tocar(0, 0), { tipo: 'juntar', region: 0 })).toMatchObject({
      tipo: 'nada-que-juntar',
    });
  });
});

describe('soltar una página', () => {
  const soltar: Accion = { tipo: 'soltar', region: 0, pagina: 7 };

  it('parte la página enorme y deja las otras quince en su sitio', () => {
    const estado = tras({}, tocar(0, 0), soltar);
    expect(estado.regiones[0]).toMatchObject({ forma: 'pequenas', bloque: null });
    expect(dibujarMarcos(estado.marcos)).toBe(`${'t'.repeat(7)}.${'t'.repeat(8)} ${LIBRE} ${LIBRE}`);
  });

  it('volver a tocarla cuesta otro fallo', () => {
    expect(tras({}, tocar(0, 7), soltar, tocar(0, 7))).toMatchObject({ fallos: 2 });
  });

  it('en una reserva, el marco vuelve a quedar guardado', () => {
    const estado = tras({ politica: 'reservar' }, tocar(0, 7), tocar(0, 8), soltar);
    expect(estado.regiones[0]).toMatchObject({ forma: 'reservada', tocadas: [8] });
    expect(motor.examinar(estado, 'marco-7')?.valor).toBe('guardado para la región A');
    expect(narracion({ politica: 'reservar' }, tocar(0, 7), tocar(0, 8), soltar)).toContain(
      'vuelve a quedar guardado para ella',
    );
  });

  it('al soltar la última, la reserva se deshace y otra región puede tener el bloque', () => {
    const configuracion = { politica: 'reservar', memoria: `${LIBRE} m${LIBRE.slice(1)}` } as const;
    expect(ultimoSuceso(configuracion, tocar(0, 7), soltar)).toMatchObject({
      tipo: 'deshace-la-reserva',
      bloque: 0,
    });
    const estado = tras(configuracion, tocar(0, 7), soltar, tocar(1, 0));
    expect(estado.regiones).toMatchObject([
      { forma: 'vacia', bloque: null },
      { forma: 'reservada', bloque: 0 },
    ]);
  });

  it('una región que lo ha soltado todo se atiende como la que nunca se tocó', () => {
    const conHueco = `.${LLENO.slice(1)} ${LLENO}`;
    const estado = tras({ memoria: conHueco }, tocar(0, 7), soltar);
    expect(estado.regiones[0]).toMatchObject({ forma: 'vacia', tocadas: [] });
    expect(
      tras({ memoria: conHueco }, tocar(0, 7), soltar, { tipo: 'cerrar-otro' }, tocar(0, 7)),
    ).toMatchObject({
      regiones: [{ forma: 'enorme' }, {}],
    });
  });

  it('no hay nada que soltar si la página no está', () => {
    expect(ultimoSuceso({}, soltar)).toMatchObject({ tipo: 'nada-que-soltar' });
  });
});

describe('mover una página de sitio', () => {
  it('es un paso de la compactación', () => {
    const estado = tras({ memoria: `m${LIBRE.slice(1)}` }, { tipo: 'mover' });
    expect(dibujarMarcos(estado.marcos)).toBe(`${LIBRE.slice(1)}m`);
    expect(estado.copias).toBe(1);
  });

  it('dice que ha terminado cuando no queda nada que mover', () => {
    expect(ultimoSuceso({}, { tipo: 'mover' })).toMatchObject({ tipo: 'nada-que-mover' });
  });
});

describe('cambiar lo que hay alrededor', () => {
  it('coloca y quita páginas de otros', () => {
    const estado = tras(
      {},
      { tipo: 'colocar', marco: 4, que: 'otro' },
      { tipo: 'colocar', marco: 6, que: 'sistema' },
      { tipo: 'colocar', marco: 4, que: 'nada' },
    );
    expect(dibujarMarcos(estado.marcos)).toBe(`......f${'.'.repeat(9)} ${LIBRE} ${LIBRE}`);
  });

  it('no repite el número de una página que ya hubo', () => {
    const estado = tras(
      { memoria: `m${LIBRE.slice(1)}` },
      { tipo: 'colocar', marco: 0, que: 'nada' },
      { tipo: 'colocar', marco: 0, que: 'otro' },
    );
    expect(estado.marcos[0]).toEqual({ de: 'otro', n: 2 });
  });

  it('no deja quitarle un marco al proceso, ni usar uno reservado, ni uno que no existe', () => {
    const quitar: Accion = { tipo: 'colocar', marco: 0, que: 'nada' };
    expect(ultimoSuceso({}, tocar(0, 0), quitar)).toMatchObject({ tipo: 'del-proceso' });
    const encima: Accion = { tipo: 'colocar', marco: 0, que: 'sistema' };
    expect(ultimoSuceso({}, tocar(0, 0), encima)).toMatchObject({ tipo: 'ocupado' });
    const enLaReserva: Accion = { tipo: 'colocar', marco: 5, que: 'otro' };
    expect(ultimoSuceso({ politica: 'reservar' }, tocar(0, 0), enLaReserva)).toMatchObject({
      tipo: 'guardado',
      region: 0,
    });
    expect(ultimoSuceso({}, { tipo: 'colocar', marco: 999, que: 'otro' })).toMatchObject({
      tipo: 'no-existe',
    });
  });

  it('cerrar los otros procesos deja solo lo que no se puede quitar', () => {
    const estado = tras({ memoria: `mfm${LIBRE.slice(3)}` }, { tipo: 'cerrar-otro' });
    expect(dibujarMarcos(estado.marcos)).toBe(`.f${LIBRE.slice(2)}`);
  });

  it('avisa si no había ninguno abierto', () => {
    expect(ultimoSuceso({}, { tipo: 'cerrar-otro' })).toMatchObject({ tipo: 'nada-que-cerrar' });
  });
});

describe('cambiar la manera de atender los fallos', () => {
  const elegir: Accion = { tipo: 'elegir', politica: 'reservar', compacta: true };

  it('vale para los fallos que vengan después', () => {
    const estado = tras({}, tocar(0, 0), elegir, tocar(1, 0));
    expect(estado.regiones.map(({ forma }) => forma)).toEqual(['enorme', 'reservada']);
  });

  it('permite o prohíbe compactar dentro del fallo', () => {
    const memoria = `m${LIBRE.slice(1)} m${LIBRE.slice(1)}`;
    expect(tras({ memoria }, elegir, tocar(0, 0))).toMatchObject({ copias: 1 });
    expect(tras({ memoria }, tocar(0, 0))).toMatchObject({ copias: 0 });
  });

  it('no cambia nada si ya se atendían así', () => {
    expect(ultimoSuceso({}, elegir, elegir)).toMatchObject({ tipo: 'ya-se-hacia' });
    expect(ultimoSuceso({}, elegir)).toMatchObject({ tipo: 'elige' });
  });
});

describe('el guion', () => {
  it('propone lo que falta, en orden, y acaba', () => {
    const guion = [tocar(0, 0), tocar(1, 0)];
    const inicio = motor.iniciar({ ...base, guion });
    expect(motor.siguiente(inicio)).toEqual(guion[0]);
    const medio = motor.reducir(inicio, tocar(0, 0)).estado;
    expect(motor.siguiente(medio)).toEqual(guion[1]);
    expect(motor.siguiente(motor.reducir(medio, tocar(1, 0)).estado)).toBeNull();
  });

  it('si el lector hace otra cosa, el guion espera', () => {
    const guion = [tocar(0, 0)];
    const estado = tras({ guion }, tocar(1, 0));
    expect(motor.siguiente(estado)).toEqual(guion[0]);
  });

  it('un paso del guion que ya no procede se gasta igual', () => {
    const estado = tras({ guion: [{ tipo: 'mover' }] }, { tipo: 'mover' });
    expect(motor.siguiente(estado)).toBeNull();
  });
});

describe('lo que se puede señalar', () => {
  it('una página conserva su nombre al cambiar de marco', () => {
    const antes = tras({ memoria: `m${LIBRE.slice(1)}` });
    const despues = motor.reducir(antes, { tipo: 'mover' }).estado;
    expect(motor.examinar(antes, 'otro-1')?.padre).toBe('marco-0');
    expect(motor.examinar(despues, 'otro-1')?.padre).toBe('marco-15');
  });

  it('un bloque dice cuántos marcos le quedan libres y por qué no sirve', () => {
    const estado = tras({ memoria: `f${LIBRE.slice(1)} ${LIBRE}` });
    expect(motor.examinar(estado, 'bloque-0')).toMatchObject({ valor: '15 libres de 16' });
    const casiLleno = tras({ memoria: `.${LLENO.slice(1)}` });
    expect(motor.examinar(casiLleno, 'bloque-0')).toMatchObject({ valor: '1 libre de 16' });
    expect(motor.examinar(estado, 'bloque-1')).toMatchObject({ valor: 'libre entero' });
  });

  it('el proceso dice cuánta memoria tiene y cuánta ha usado', () => {
    const estado = tras({}, tocar(0, 0));
    expect(motor.examinar(estado, 'proceso')?.cifras).toEqual([
      { nombre: 'Marcos que tiene', valor: '16', categoria: 'ilustracion' },
      { nombre: 'Páginas que ha tocado', valor: '1', categoria: 'ilustracion' },
      { nombre: 'Fallos de página', valor: '1', categoria: 'ilustracion' },
    ]);
  });

  it('no hay más piezas que las que existen', () => {
    for (const id of ['marco-48', 'bloque-3', 'region-2', 'otro-1', 'tuya-0-0', 'nada']) {
      expect(motor.examinar(tras({}), id)).toBeNull();
    }
  });
});
