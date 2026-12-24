import { describe, expect, it } from 'vitest';
import {
  alternativas,
  avanzar,
  candidatosDe,
  iniciar,
  leQueda,
  leToca,
  listos,
  mayorAusencia,
  media,
  respuesta,
  retorno,
  siguiente,
} from './maquina.ts';
import type { Configuracion, Encargo, Estado, Politica, Suceso, Trabajo } from './maquina.ts';

const BASE: Configuracion = {
  politica: 'fifo',
  encargos: [],
  cuanto: 10,
  cambio: 0,
  retiene: false,
  cupo: 10,
  olvida: false,
  impulso: null,
  semilla: 7,
};

/** Trabajos escritos en corto: `A:0+100` llega en el 0 y dura 100. */
const encargos = (texto: string, resto: Partial<Encargo> = {}): readonly Encargo[] =>
  texto.split(' ').map((uno) => {
    const [, nombre = '', llega = '', dura = ''] = /^(\w+):(\d+)\+(\d+)$/u.exec(uno) ?? [];
    return { nombre, llega: Number(llega), dura: Number(dura), ...resto };
  });

const con = (politica: Politica, trabajos: string, resto: Partial<Configuracion> = {}): Configuracion => ({
  ...BASE,
  politica,
  encargos: encargos(trabajos),
  ...resto,
});

const correr = (
  configuracion: Configuracion,
  pasos = 200,
): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } => {
  let estado = iniciar(configuracion);
  const sucesos: Suceso[] = [];
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = siguiente(estado);
    if (accion === null) break;
    const transicion = avanzar(estado, accion);
    ({ estado } = transicion);
    sucesos.push(...transicion.sucesos);
  }
  return { estado, sucesos };
};

const INICIALES = { corre: '', cambia: 'c', retiene: 'r', parado: 'p' } as const;
/** `A10 c1 B5`: corre A 10 ms, el cambio cuesta 1 y corre B 5. */
const tira = ({ tramos }: Estado): string =>
  tramos
    .map(({ clase, quien, desde, hasta }) => `${INICIALES[clase]}${quien ?? ''}${String(hasta - desde)}`)
    .join(' ');

const medias = (estado: Estado): readonly [number, number] => [
  Math.round((media(estado, retorno)?.valor ?? -1) * 10) / 10,
  Math.round((media(estado, respuesta)?.valor ?? -1) * 10) / 10,
];
const cual = (estado: Estado, nombre: string): Trabajo => {
  const trabajo = estado.trabajos.find((candidato) => candidato.nombre === nombre);
  if (trabajo === undefined) throw new Error(`No hay ningún ${nombre}`);
  return trabajo;
};

describe('los ejemplos de OSTEP salen como en el libro', () => {
  it.each<[string, Configuracion, string, readonly [number, number]]>([
    [
      'figura 7.1, tres iguales por orden de llegada',
      con('fifo', 'A:0+10 B:0+10 C:0+10'),
      'A10 B10 C10',
      [20, 10],
    ],
    ['figura 7.2, el convoy', con('fifo', 'A:0+100 B:0+10 C:0+10'), 'A100 B10 C10', [110, 70]],
    ['figura 7.3, el más corto primero', con('sjf', 'A:0+100 B:0+10 C:0+10'), 'B10 C10 A100', [50, 10]],
    [
      'figura 7.4, los cortos llegan tarde',
      con('sjf', 'A:0+100 B:10+10 C:10+10'),
      'A100 B10 C10',
      [103.3, 63.3],
    ],
    [
      'figura 7.5, se le quita el procesador',
      con('stcf', 'A:0+100 B:10+10 C:10+10'),
      'A10 B10 C10 A90',
      [50, 3.3],
    ],
    ['figura 7.6, de un tirón', con('sjf', 'A:0+5 B:0+5 C:0+5'), 'A5 B5 C5', [10, 5]],
    [
      'figura 7.7, por turnos de 1',
      con('turnos', 'A:0+5 B:0+5 C:0+5', { cuanto: 1 }),
      'A1 B1 C1 A1 B1 C1 A1 B1 C1 A1 B1 C1 A1 B1 C1',
      [14, 1],
    ],
  ])('%s', (_, configuracion, esperada, medidas) => {
    const { estado } = correr(configuracion);
    expect(tira(estado)).toBe(esperada);
    expect(medias(estado)).toEqual(medidas);
  });

  const conDisco: readonly Encargo[] = [
    { nombre: 'A', llega: 0, dura: 50, disco: { cada: 10, tarda: 10 } },
    { nombre: 'B', llega: 0, dura: 50 },
  ];

  it('figuras 7.8 y 7.9: sin soltar el procesador se tarda 140, y soltándolo, 100', () => {
    const sin = correr(con('stcf', 'A:0+1', { encargos: conDisco, retiene: true })).estado;
    expect(tira(sin)).toBe('A10 rA10 A10 rA10 A10 rA10 A10 rA10 A10 B50');
    expect(sin.ahora).toBe(140);
    const soltando = correr(con('stcf', 'A:0+1', { encargos: conDisco })).estado;
    expect(tira(soltando)).toBe('A10 B10 A10 B10 A10 B10 A10 B20 A10');
    expect(soltando.ahora).toBe(100);
  });

  it('figura 8.2: un trabajo largo baja una cola en cada turno y se queda en la última', () => {
    let estado = iniciar(con('mlfq', 'A:0+200'));
    const niveles = [cual(estado, 'A').nivel];
    for (let paso = 0; paso < 4; paso += 1) {
      estado = avanzar(estado, { elige: 'A' }).estado;
      niveles.push(cual(estado, 'A').nivel);
    }
    expect(niveles).toEqual([2, 1, 0, 0, 0]);
  });

  it('figura 8.3: uno corto que llega tarde acaba en dos turnos', () => {
    const { estado } = correr(con('mlfq', 'A:0+180 B:100+20'));
    expect(tira(estado)).toBe('A100 B20 A80');
  });

  it('figura 9.3: con 100, 50 y 250 billetes corren A, B, C, C, C, A, C y C', () => {
    const proporcion: readonly Encargo[] = [
      { nombre: 'A', llega: 0, dura: 100, billetes: 100 },
      { nombre: 'B', llega: 0, dura: 100, billetes: 50 },
      { nombre: 'C', llega: 0, dura: 100, billetes: 250 },
    ];
    const { estado, sucesos } = correr(con('pasos', 'A:0+1', { encargos: proporcion, cuanto: 1 }), 8);
    expect(sucesos.map((suceso) => (suceso.tipo === 'corre' ? suceso.quien : '?')).join('')).toBe('ABCCCACC');
    expect(estado.trabajos.map(({ recuento }) => recuento)).toEqual([200, 200, 200]);
  });
});

describe('cuándo se vuelve a elegir', () => {
  it('por orden de llegada no se le quita el procesador a nadie', () => {
    const { estado } = correr(con('fifo', 'A:0+30 B:5+1 C:3+1'));
    expect(tira(estado)).toBe('A30 C1 B1');
  });

  it('por turnos, quien llega mientras otro corre se pone delante de él', () => {
    const { estado } = correr(con('turnos', 'A:0+20 B:10+10'));
    expect(tira(estado)).toBe('A10 B10 A10');
  });

  it('por turnos, el que vuelve del disco empieza un turno entero', () => {
    const { estado } = correr(
      con('turnos', 'A:0+1', {
        encargos: [
          { nombre: 'A', llega: 0, dura: 18, disco: { cada: 6, tarda: 2 } },
          { nombre: 'B', llega: 0, dura: 20 },
        ],
      }),
    );
    expect(tira(estado)).toBe('A6 B10 A6 B10 A6');
  });

  it('con varias colas, el que llega arriba interrumpe al de abajo, que conserva su turno', () => {
    const { estado, sucesos } = correr(con('mlfq', 'A:0+40 B:13+3'), 4);
    expect(tira(estado)).toBe('A13 B3 A7');
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['corre', 'corre', 'llega', 'corre', 'corre']);
    expect(cual(estado, 'A')).toMatchObject({ nivel: 0, deCupo: 0, deTurno: 0 });
  });

  it('a mano se puede elegir a cualquiera de los que están, y se vuelve a elegir si llega otro', () => {
    let estado = iniciar(con('a-mano', 'A:0+10 B:0+10 C:4+10'));
    expect(alternativas(estado)).toEqual([{ elige: 'A' }, { elige: 'B' }]);
    expect(siguiente(estado)).toEqual({ elige: 'A' });
    ({ estado } = avanzar(estado, { elige: 'B' }));
    expect(tira(estado)).toBe('B4');
    expect(alternativas(estado)).toEqual([{ elige: 'A' }, { elige: 'B' }, { elige: 'C' }]);
  });

  it('con una política solo se puede hacer lo que ella dice', () => {
    const estado = iniciar(con('sjf', 'A:0+10 B:0+3'));
    expect(alternativas(estado)).toEqual([{ elige: 'B' }]);
    for (const elige of ['A', 'Z', null]) {
      const transicion = avanzar(estado, { elige });
      expect(transicion.estado).toBe(estado);
      expect(transicion.sucesos).toEqual([{ tipo: 'no-le-toca', quien: elige, leToca: 'B' }]);
    }
  });

  it('si no hay nadie, el procesador se queda parado hasta que llega alguien', () => {
    const inicial = iniciar(con('fifo', 'A:7+3'));
    expect(siguiente(inicial)).toEqual({ elige: null });
    expect(alternativas(inicial)).toEqual([{ elige: null }]);
    const { estado, sucesos } = avanzar(inicial, { elige: null });
    expect(sucesos).toEqual([
      { tipo: 'parado', desde: 0, hasta: 7 },
      { tipo: 'llega', quien: 'A', cuando: 7 },
    ]);
    expect(tira(correr(con('a-mano', 'A:7+3')).estado)).toBe('p7 A3');
    expect(estado.ahora).toBe(7);
  });

  it('cuando han acabado todos no queda nada que hacer', () => {
    const { estado } = correr(con('fifo', 'A:0+3'));
    expect(siguiente(estado)).toBeNull();
    expect(alternativas(estado)).toEqual([]);
    expect(leToca(estado)).toBeUndefined();
    expect(avanzar(estado, { elige: null }).sucesos).toEqual([
      { tipo: 'no-le-toca', quien: null, leToca: null },
    ]);
  });
});

describe('lo que cuesta cambiar', () => {
  it('se paga al pasar de uno a otro, y no al empezar ni al seguir con el mismo', () => {
    expect(tira(correr(con('turnos', 'A:0+20 B:0+10', { cambio: 1 })).estado)).toBe('A10 c1 B10 c1 A10');
    expect(tira(correr(con('turnos', 'A:0+30', { cambio: 1 })).estado)).toBe('A30');
  });

  it('retrasa la primera vez que corre cada uno', () => {
    const { estado } = correr(con('fifo', 'A:0+5 B:0+5', { cambio: 2 }));
    expect(estado.trabajos.map(respuesta)).toEqual([0, 7]);
    expect(estado.trabajos.map(retorno)).toEqual([5, 12]);
  });

  it('si llega alguien durante el cambio, el elegido corre al menos 1 ms', () => {
    const { estado } = correr(con('stcf', 'A:0+3 B:0+10 C:4+1', { cambio: 2 }), 2);
    expect(tira(estado)).toBe('A3 c2 B1');
  });
});

describe('las colas que aprenden', () => {
  const TRAMPA: readonly Encargo[] = [
    { nombre: 'A', llega: 0, dura: 90 },
    { nombre: 'B', llega: 0, dura: 90, disco: { cada: 9, tarda: 1 } },
  ];

  it('si se perdona lo gastado, soltar el procesador a tiempo basta para no bajar nunca', () => {
    let estado = iniciar(con('mlfq', 'A:0+1', { encargos: TRAMPA, olvida: true }));
    for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
      ({ estado } = avanzar(estado, accion));
      expect(cual(estado, 'B').nivel).toBe(2);
      expect(cual(estado, 'B').deCupo).toBeLessThan(10);
    }
    expect(cual(estado, 'B').acabo).toBe(109);
  });

  it('si se cuenta todo, el tramposo baja en cuanto suma su cupo', () => {
    const { estado, sucesos } = correr(con('mlfq', 'A:0+1', { encargos: TRAMPA }), 4);
    expect(tira(estado)).toBe('A10 B9 A1 B1');
    expect(sucesos.at(-1)).toMatchObject({ quien: 'B', motivo: 'baja', cuanto: 1 });
  });

  it('el que agota el cupo justo al ponerse a esperar baja igual, si se cuenta', () => {
    const disco: readonly Encargo[] = [{ nombre: 'A', llega: 0, dura: 40, disco: { cada: 10, tarda: 5 } }];
    const cuenta = avanzar(iniciar(con('mlfq', 'A:0+1', { encargos: disco })), { elige: 'A' }).estado;
    expect(cual(cuenta, 'A')).toMatchObject({ nivel: 1, deCupo: 0, situacion: 'esperando', vuelve: 15 });
    const perdona = avanzar(iniciar(con('mlfq', 'A:0+1', { encargos: disco, olvida: true })), {
      elige: 'A',
    }).estado;
    expect(cual(perdona, 'A')).toMatchObject({ nivel: 2, deCupo: 0 });
    const abajo = correr(con('mlfq', 'A:0+1', { encargos: disco }), 7).estado;
    expect(cual(abajo, 'A').nivel).toBe(0);
  });

  it('con un cupo de varios turnos se rota dentro de la misma cola', () => {
    const { sucesos } = correr(con('mlfq', 'A:0+40 B:0+40', { cupo: 20 }), 5);
    expect(sucesos.map((suceso) => (suceso.tipo === 'corre' ? suceso.quien + suceso.motivo : ''))).toEqual([
      'Aturno',
      'Bturno',
      'Abaja',
      'Bbaja',
      'Aturno',
    ]);
  });

  it('el impulso los sube a todos y les devuelve el cupo entero', () => {
    const { estado, sucesos } = correr(con('mlfq', 'A:0+60', { impulso: 25 }), 3);
    expect(sucesos.at(-1)).toEqual({ tipo: 'impulso', cuando: 25, suben: ['A'] });
    expect(cual(estado, 'A')).toMatchObject({ nivel: 2, deCupo: 0, hecho: 25 });
    expect(estado.proximoImpulso).toBe(50);
  });

  it('si el procesador ha estado parado varios impulsos, solo se da uno', () => {
    const { estado, sucesos } = correr(con('mlfq', 'A:95+5', { impulso: 30 }), 1);
    expect(sucesos.filter(({ tipo }) => tipo === 'impulso')).toHaveLength(1);
    expect(estado.proximoImpulso).toBe(120);
    expect(estado.impulsos).toEqual([95]);
  });

  it('las demás políticas no hacen caso del impulso', () => {
    const { sucesos } = correr(con('turnos', 'A:0+60', { impulso: 5 }));
    expect(sucesos.some(({ tipo }) => tipo === 'impulso')).toBe(false);
  });

  it('sin impulso, el de abajo no corre mientras haya alguien arriba', () => {
    const habladores: readonly Encargo[] = [
      { nombre: 'A', llega: 0, dura: 40 },
      { nombre: 'B', llega: 20, dura: 30, disco: { cada: 5, tarda: 5 } },
      { nombre: 'C', llega: 20, dura: 30, disco: { cada: 5, tarda: 5 } },
    ];
    const { estado } = correr(con('mlfq', 'A:0+1', { encargos: habladores, olvida: true }));
    expect(mayorAusencia(estado, cual(estado, 'A'))).toBe(60);
  });
});

describe('el reparto en proporción', () => {
  const de = (billetes: readonly number[]): readonly Encargo[] =>
    billetes.map((cuantos, lugar) => ({
      nombre: 'ABC'[lugar] ?? '',
      llega: 0,
      dura: 10_000,
      billetes: cuantos,
    }));

  it('el sorteo se acerca a la proporción en muchos turnos', () => {
    const { estado } = correr(con('loteria', 'A:0+1', { encargos: de([75, 25]), cuanto: 1 }), 4000);
    expect(cual(estado, 'A').hecho / estado.ahora).toBeCloseTo(0.75, 1);
  });

  it('con otra semilla salen otros ganadores', () => {
    const tirar = (semilla: number) =>
      tira(correr(con('loteria', 'A:0+1', { encargos: de([1, 1, 1]), semilla }), 20).estado);
    expect(tirar(1)).not.toBe(tirar(2));
    expect(tirar(1)).toBe(tirar(1));
  });

  it('quien llega de nuevas no monopoliza el procesador para recuperar lo que no estaba', () => {
    const { estado } = correr(con('pasos', 'A:0+400 B:200+100'), 26);
    expect(cual(estado, 'B').recuento).toBeGreaterThanOrEqual(2000);
    expect(mayorAusencia(estado, cual(estado, 'A'))).toBe(10);
  });

  it('un turno a medias cuenta a medias', () => {
    const encargo: readonly Encargo[] = [
      { nombre: 'A', llega: 0, dura: 50, billetes: 100, disco: { cada: 5, tarda: 1 } },
    ];
    const { estado } = avanzar(iniciar(con('pasos', 'A:0+1', { encargos: encargo })), { elige: 'A' });
    expect(cual(estado, 'A').recuento).toBe(50);
  });
});

describe('las medidas', () => {
  it('no cuentan a los que aún no han empezado ni a los que no han acabado', () => {
    const { estado } = correr(con('fifo', 'A:0+10 B:0+10 C:5+10'), 2);
    expect(media(estado, retorno)).toEqual({ valor: 15, de: 2 });
    expect(media(iniciar(con('fifo', 'A:0+10')), respuesta)).toBeNull();
    expect(estado.trabajos.map(retorno)).toEqual([10, 20, null]);
    expect(estado.trabajos.map(respuesta)).toEqual([0, 10, null]);
  });

  it('la mayor ausencia mira antes de empezar, entre dos ratos y lo que va de espera', () => {
    const ausencias = ({ estado }: { readonly estado: Estado }) =>
      estado.trabajos.map((trabajo) => mayorAusencia(estado, trabajo));
    expect(ausencias(correr(con('turnos', 'A:0+20 B:0+10 C:0+10')))).toEqual([20, 10, 20]);
    expect(ausencias(correr(con('fifo', 'A:0+30 B:10+5'), 1))).toEqual([0, 20]);
  });

  it('lo que queda se cuenta hasta la próxima espera', () => {
    const [trabajo] = iniciar(
      con('fifo', 'A:0+1', { encargos: [{ nombre: 'A', llega: 0, dura: 12, disco: { cada: 5, tarda: 1 } }] }),
    ).trabajos;
    if (trabajo === undefined) throw new Error('No hay trabajo');
    expect(leQueda(trabajo)).toBe(5);
    expect(leQueda({ ...trabajo, hecho: 10, deRafaga: 0 })).toBe(2);
    expect(leQueda({ ...trabajo, disco: null })).toBe(12);
  });
});

describe('los números de la configuración', () => {
  it('se quedan en lo que el simulador puede seguir', () => {
    const estado = iniciar({
      ...BASE,
      cuanto: 0,
      cambio: -3,
      cupo: Number.NaN,
      impulso: 0.5,
      encargos: Array.from({ length: 9 }, (_, lugar) => ({
        nombre: String(lugar),
        llega: -1,
        dura: 0,
        disco: { cada: 0, tarda: 99_999 },
        billetes: 0,
      })),
    });
    expect(estado.reglas).toMatchObject({ cuanto: 1, cambio: 0, cupo: 1, impulso: 1 });
    expect(estado.trabajos).toHaveLength(6);
    expect(estado.trabajos[0]).toMatchObject({
      llega: 0,
      dura: 1,
      disco: { cada: 1, tarda: 10_000 },
      billetes: 1,
      situacion: 'listo',
    });
    const enorme = iniciar(con('fifo', 'A:99999+99999', { cuanto: 99_999, cambio: 5000 }));
    expect(enorme.reglas).toMatchObject({ cuanto: 10_000, cambio: 1000, impulso: null });
    expect(enorme.trabajos[0]).toMatchObject({ llega: 10_000, dura: 10_000, billetes: 100, disco: null });
    expect(listos(enorme)).toEqual([]);
  });
});

describe('lo que se decide en cada trozo', () => {
  const elecciones = (configuracion: Configuracion, pasos?: number) =>
    correr(configuracion, pasos).estado.tramos.map(({ elecciones: suyas = [] }) =>
      suyas
        .map(
          ({ cuando, nivel, candidatos }) =>
            `${String(cuando)}@${String(nivel)} ${candidatos.map(({ nombre, medida }) => `${nombre}${String(medida)}`).join(' ')}`,
        )
        .join('; '),
    );

  it('se apunta con lo que miraba la política, en el orden de la cola', () => {
    expect(elecciones(con('stcf', 'A:0+20 B:5+10'))).toEqual(['0@2 A20', '5@2 A15 B10', '15@2 A15']);
    expect(elecciones(con('sjf', 'A:0+20 B:0+10'))).toEqual(['0@2 A20 B10', '10@2 A20']);
    expect(elecciones(con('fifo', 'A:0+3 B:0+4'))).toEqual(['0@2 A0 B0', '3@2 B0']);
    expect(elecciones(con('pasos', 'A:0+10 B:0+10'), 1)).toEqual(['0@2 A0 B0']);
  });

  it('si sigue el mismo, solo se apunta cuando podía haber cambiado algo', () => {
    // A corre solo hasta el 12: al bajar de cola se apunta, y cuando llega B, también.
    expect(elecciones(con('mlfq', 'A:0+30 B:12+5'))).toEqual([
      '0@2 A2; 10@1 A1',
      '12@2 A1 B2',
      '17@1 A1; 25@0 A0',
    ]);
    expect(elecciones(con('turnos', 'A:0+30'))).toEqual(['0@2 A0']);
  });

  it('en la cola están los listos, y nadie más', () => {
    const estado = iniciar(con('loteria', 'A:0+5 B:0+5 C:9+5'));
    expect(candidatosDe(estado).map(({ nombre }) => nombre)).toEqual(['A', 'B']);
  });

  it('un rato parado o retenido no se elige', () => {
    expect(elecciones(con('fifo', 'A:4+1'))).toEqual(['', '4@2 A0']);
  });
});
