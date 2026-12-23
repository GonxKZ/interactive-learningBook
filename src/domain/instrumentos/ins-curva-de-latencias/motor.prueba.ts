import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeLaCurva } from './instrumento.ts';
import { TAMANOS, medidaDe, motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const maquina: Configuracion = {
  caches: [
    { kib: 32, vias: 8, ciclos: 4 },
    { kib: 1024, vias: 8, ciclos: 14 },
  ],
  memoria: 400,
  tlb: null,
  pagina: 2048,
  semilla: 2026,
};

const tras = (configuracion: Configuracion, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => motor.reducir(estado, accion).estado, motor.iniciar(configuracion));

const medir = (configuracion: Configuracion, kib: number) =>
  medidaDe(tras(configuracion, { tipo: 'medir', kib }), kib);

const texto = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('lo que cuesta un salto', () => {
  it.each([
    [4, 4],
    [32, 4],
    [64, 14],
    [1024, 14],
    [2048, 400],
    [16_384, 400],
  ])('con una lista de %i KiB son %i ciclos', (kib, ciclos) => {
    expect(medir(maquina, kib)?.ciclos).toBe(ciclos);
  });

  it('con páginas pequeñas unos conjuntos se llenan antes que otros, y la L2 falla sin estar llena', () => {
    const conPequenas = { ...maquina, pagina: 4 } as const;
    const [, enLaL2 = 0, enLaMemoria = 0] = medir(conPequenas, 1024)?.servidas ?? [];
    expect(enLaL2).toBeGreaterThan(0);
    expect(enLaMemoria).toBeGreaterThan(0);
    expect(medir(conPequenas, 32)?.ciclos).toBe(4);
  });

  it('suma la traducción cuando las páginas no caben en la TLB', () => {
    const tlb = { entradas: 72, ciclos: 10 };
    expect(medir({ ...maquina, tlb, pagina: 4 }, 256)?.sinTraduccion).toBe(0);
    expect(medir({ ...maquina, tlb, pagina: 4 }, 512)?.sinTraduccion).toBeCloseTo(1 - 72 / 128);
    expect(medir({ ...maquina, tlb }, 16_384)?.ciclos).toBe(400);
    expect(medir({ ...maquina, tlb: { entradas: 4, ciclos: 10 } }, 16_384)?.ciclos).toBe(405);
  });

  it('una segunda caché igual que la primera no se nota', () => {
    const caches = [
      { kib: 32, vias: 8, ciclos: 4 },
      { kib: 32, vias: 8, ciclos: 14 },
    ];
    expect(medir({ ...maquina, caches }, 32)?.ciclos).toBe(4);
    expect(medir({ ...maquina, caches }, 64)?.ciclos).toBe(400);
  });
});

describe('cambiar la máquina', () => {
  const otra = { kib: 4096, vias: 16, ciclos: 50 };

  it('borra lo medido, porque era de otra', () => {
    const estado = tras(maquina, { tipo: 'medir', kib: 4 }, { tipo: 'poner-memoria', ciclos: 100 });
    expect(estado.medidas.every((medida) => medida === null)).toBe(true);
    expect(estado.ultima).toBeNull();
    expect(estado.memoria).toBe(100);
  });

  it('pone, cambia y quita cachés', () => {
    const [l1, l2] = maquina.caches;
    expect(tras(maquina, { tipo: 'poner-cache', nivel: 2, cache: otra }).caches).toEqual([l1, l2, otra]);
    expect(tras(maquina, { tipo: 'poner-cache', nivel: 0, cache: otra }).caches).toEqual([otra, l2]);
    expect(tras(maquina, { tipo: 'quitar-cache', nivel: 0 }).caches).toEqual([l2]);
  });

  it('cambia el tamaño de las páginas y la TLB', () => {
    const tlb = { entradas: 64, ciclos: 8 };
    expect(tras(maquina, { tipo: 'poner-pagina', kib: 4 }).pagina).toBe(4);
    expect(tras(maquina, { tipo: 'poner-tlb', tlb }).tlb).toEqual(tlb);
    expect(tras({ ...maquina, tlb }, { tipo: 'poner-tlb', tlb: null }).tlb).toBeNull();
  });

  const cambiaLaL1 = (cambio: Partial<Configuracion['caches'][number]>): Accion => ({
    tipo: 'poner-cache',
    nivel: 0,
    cache: { kib: 4, vias: 1, ciclos: 4, ...cambio },
  });

  it.each<[string, Accion, RegExp]>([
    ['una caché que no es potencia de dos', cambiaLaL1({ kib: 33 }), /potencia de dos de KiB/u],
    ['una caché mayor que la lista más larga', cambiaLaL1({ kib: 32_768 }), /16 MiB/u],
    ['más vías que líneas', cambiaLaL1({ vias: 128 }), /más vías que líneas/u],
    ['una caché que contesta en cero ciclos', cambiaLaL1({ ciclos: 0 }), /un ciclo/u],
    ['un piso con un hueco delante', { tipo: 'poner-cache', nivel: 3, cache: otra }, /hueco/u],
    ['quitar una que no está', { tipo: 'quitar-cache', nivel: 5 }, /No hay/u],
    ['una TLB sin entradas', { tipo: 'poner-tlb', tlb: { entradas: 0, ciclos: 4 } }, /una entrada/u],
    ['una traducción gratis', { tipo: 'poner-tlb', tlb: { entradas: 4, ciclos: 0 } }, /un ciclo/u],
    ['una memoria que tarda cero', { tipo: 'poner-memoria', ciclos: 0 }, /un ciclo/u],
    ['un tamaño que no se mide', { tipo: 'medir', kib: 5 }, /no es de los que se miden/u],
  ])('no admite %s, y explica por qué', (_, accion, motivo) => {
    const estado = motor.iniciar(maquina);
    expect(motor.reducir(estado, accion).estado).toBe(estado);
    expect(texto(estado, accion)).toMatch(motivo);
  });

  it('no deja la máquina sin cachés, ni con más de tres', () => {
    const una = tras(maquina, { tipo: 'quitar-cache', nivel: 1 });
    expect(motor.reducir(una, { tipo: 'quitar-cache', nivel: 0 }).estado).toBe(una);
    const tres = tras(maquina, { tipo: 'poner-cache', nivel: 2, cache: otra });
    expect(motor.reducir(tres, { tipo: 'poner-cache', nivel: 3, cache: otra }).estado).toBe(tres);
  });
});

describe('lo que cuenta', () => {
  it('mide los tamaños de menor a mayor, y acaba', () => {
    let estado = motor.iniciar(maquina);
    const pedidos: number[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      if (accion.tipo === 'medir') pedidos.push(accion.kib);
      estado = motor.reducir(estado, accion).estado;
    }
    expect(pedidos).toEqual(TAMANOS);
  });

  it('dice de dónde salen las líneas', () => {
    const estado = motor.iniciar(maquina);
    expect(texto(estado, { tipo: 'medir', kib: 32 })).toBe(
      'Con una lista de 32 KiB, un salto cuesta 4 ciclos. Todas las líneas salen de la L1.',
    );
    expect(texto(estado, { tipo: 'medir', kib: 2048 })).toBe(
      'Con una lista de 2 MiB, un salto cuesta 400 ciclos. Todas las líneas salen de la memoria.',
    );
    expect(texto(motor.iniciar({ ...maquina, pagina: 4 }), { tipo: 'medir', kib: 1024 })).toMatch(
      /De cada cien líneas, la L2 sirve \d+ y la memoria, \d+\.$/u,
    );
  });

  it('lo que cubre la TLB se escribe con un decimal como mucho', () => {
    const cubre = (entradas: number): string | undefined =>
      motor.examinar(motor.iniciar({ ...maquina, pagina: 4, tlb: { entradas, ciclos: 10 } }), 'tlb')
        ?.explicacion;
    expect(cubre(72)).toMatch(/cubre 288 KiB\./u);
    expect(cubre(300)).toMatch(/cubre 1,2 MiB\./u);
    expect(cubre(1024)).toMatch(/cubre 4 MiB\./u);
  });

  it('enseña cada piso y cada punto de la curva', () => {
    const estado = tras(maquina, { tipo: 'medir', kib: 64 });
    expect(motor.piezas(estado)).toEqual(['cache/0', 'cache/1', 'memoria', 'curva']);
    expect(motor.examinar(estado, 'cache/1')).toMatchObject({ nombre: 'L2', valor: '1 MiB' });
    expect(motor.examinar(estado, 'punto/64')).toMatchObject({ padre: 'curva', valor: '14 ciclos' });
    expect(motor.examinar(estado, 'punto/128')).toMatchObject({ valor: 'sin medir' });
    for (const id of ['cache/7', 'punto/5', 'tlb', 'cache/x', 'otra/1'])
      expect(motor.examinar(estado, id)).toBeNull();
  });
});

describe('las escenas', () => {
  it('son las que cita el capítulo', () => {
    expect(mesaDeLaCurva.escenarios.map(({ id }) => id)).toEqual(['escalones', 'dos-paginas', 'libre']);
  });

  it('la explicación de las dos páginas separa lo que es de la TLB de lo que es de la L2', () => {
    const escena = mesaDeLaCurva.escenarios.find(({ id }) => id === 'dos-paginas');
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(respuesta !== null && 'explicacion' in respuesta ? respuesta.explicacion : '').toMatch(
      /Con la de 512 KiB\..*de 247 ciclos a 14, y la TLB solo explica 7\..*líneas, 9600 se van a la memoria\.$/u,
    );
  });

  it('en la libre, la TLB pone un escalón donde no hay ninguna caché', () => {
    const libre = mesaDeLaCurva.escenarios.find(({ id }) => id === 'libre')?.configuracion ?? maquina;
    expect(medir(libre, 256)?.ciclos).toBe(14);
    expect(medir(libre, 512)?.ciclos).toBeGreaterThan(15);
    expect(medir({ ...libre, pagina: 2048 }, 512)?.ciclos).toBe(14);
  });
});
