import { describe, expect, it } from 'vitest';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-base-y-limite/estado.ts';
import { enQueCae } from '#dominio/instrumentos/ins-base-y-limite/identificadores.ts';
import { mesaDeRepartos } from '#dominio/instrumentos/ins-base-y-limite/instrumento.ts';
import {
  ESPACIO,
  KIB,
  MEMORIA,
  SISTEMA,
  huecos,
  tramosDe,
} from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import type { Programa } from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import { escenaComparada, partidaDe } from '#dominio/laboratorios/nucleo/historias.ts';
import {
  cintas,
  cuentaDe,
  dondeEsta,
  elAbierto,
  elDeLaNota,
  elQueNoCabe,
  hiloDe,
  loQuePide,
  marcasDeLaRegla,
  rachas,
  sitioDelNombre,
} from './dibujo.ts';
import type { Franja, Hilo } from './dibujo.ts';

const { motor, escenarios } = mesaDeRepartos;
type Escena = (typeof escenarios)[number];

interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

/** Los pasos de una historia, desde donde la coge el lector. */
function pasosDe(escena: Escena): readonly Paso[] {
  let estado = partidaDe(motor, escena);
  const pasos: Paso[] = [{ estado, sucesos: [] }];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    pasos.push(paso);
    ({ estado } = paso);
  }
  return pasos;
}

const escena = (id: string): Escena => {
  const encontrada = escenarios.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return encontrada;
};

const laOtra = (id: string): Escena => {
  const otra = escenaComparada(escena(id));
  if (otra === null) throw new Error(`«${id}» no compara nada`);
  return otra;
};

const TODOS = escenarios.flatMap((una) => {
  const otra = escenaComparada(una);
  return [...pasosDe(una), ...(otra === null ? [] : pasosDe(otra))];
});

const programaDe = ({ programas }: Estado, id: string): Programa => {
  const suyo = programas.find((programa) => programa.id === id);
  if (suyo === undefined) throw new Error(`no hay ningún programa «${id}»`);
  return suyo;
};

const final = (una: Escena): Estado => {
  const ultimo = pasosDe(una).at(-1);
  if (ultimo === undefined) throw new Error('la historia está vacía');
  return ultimo.estado;
};

/** Pide una dirección con todo lo de la escena ya hecho, y espera a que conteste la MMU. */
function pedir(id: string, programa: string, direccion: number, operacion: 'leer' | 'escribir'): Estado {
  let { estado } = motor.reducir(final(escena(id)), { tipo: 'acceder', programa, direccion, operacion });
  while (estado.tarea !== null) ({ estado } = motor.reducir(estado, { tipo: 'seguir' }));
  return estado;
}

/** Un acceso con la comparación quitada y varios programas de 48 KiB, uno encima de otro desde el 64. */
function pedirSinLimite(programas: readonly string[], direccion: number): Estado {
  const { configuracion } = escena('libre');
  let estado = motor.iniciar({ ...configuracion, esquema: 'entero', conLimite: false, guion: [] });
  const programa = programas.at(-1) ?? '';
  const ordenes = [
    ...programas.map((id) => ({ tipo: 'cargar', programa: id }) as const),
    { tipo: 'acceder', programa, direccion, operacion: 'leer' } as const,
  ];
  for (const orden of ordenes) {
    ({ estado } = motor.reducir(estado, orden));
    while (estado.tarea !== null) ({ estado } = motor.reducir(estado, { tipo: 'seguir' }));
  }
  return estado;
}

/** La cuenta como se lee en el dibujo, sin los espacios de los millares. */
const escrita = (estado: Estado): readonly string[] =>
  cuentaDe(estado).map(({ rotulo, signo, numero, sale }) =>
    [rotulo, signo, numero?.replaceAll('\u202F', ''), sale].filter(Boolean).join(' '),
  );

const seTocan = (una: Franja, otra: Franja): boolean =>
  una.desde < otra.desde + otra.mide && otra.desde < una.desde + una.mide;

describe('los programas', () => {
  it('cada uno sale como dice el motor que está', () => {
    const dicho = {
      dentro: 'En la memoria',
      entrando: 'Cargándose',
      'no-cabe': 'No cabe',
      'sin-cargar': 'Sin cargar',
    };
    for (const { estado } of TODOS) {
      for (const programa of estado.programas) {
        const valor = motor.examinar(estado, programa.id)?.valor;
        expect(`${programa.id}: ${dicho[dondeEsta(estado, programa)]}`).toBe(
          `${programa.id}: ${String(valor)}`,
        );
      }
    }
  });

  it('se enseña por dentro el del último paso', () => {
    const pasos = pasosDe(escena('una-suma-por-acceso'));
    const abiertos = pasos.map(({ estado, sucesos }) => elAbierto(estado, sucesos, null)?.id);
    expect([...new Set(abiertos)]).toEqual(['editor', 'reloj']);
  });

  it('el que abre el lector sigue abierto hasta que la historia pasa a otro momento', () => {
    const [primero, segundo] = pasosDe(escena('una-suma-por-acceso'));
    if (primero === undefined || segundo === undefined) throw new Error('la escena no tiene pasos');
    const reloj = { programa: 'reloj', estado: primero.estado };
    expect(elAbierto(primero.estado, primero.sucesos, reloj)?.id).toBe('reloj');
    expect(elAbierto(segundo.estado, segundo.sucesos, reloj)?.id).toBe('editor');
  });

  it('una nota es de un programa si habla de él, de su tabla, de lo que ve o de lo que tiene en la RAM', () => {
    const { estado } = pasosDe(escena('una-suma-por-acceso'))[0] ?? {};
    if (estado === undefined) throw new Error('la escena no tiene pasos');
    const deQuien = (nota: string): string | undefined => elDeLaNota(estado, (id) => id === nota)?.id;
    for (const id of ['reloj', 'tabla-reloj', 'tabla-reloj/base', 'reloj/ve-pila', 'reloj/espacio']) {
      expect(deQuien(id), id).toBe('reloj');
    }
    expect(deQuien('mmu')).toBeUndefined();
    expect(deQuien('ram')).toBeUndefined();
  });

  it('antes de cargarlo se ve lo que va a pedir', () => {
    const { programas } = final(escena('no-cabe'));
    const dibujo = programas.find(({ id }) => id === 'dibujo') ?? { id: '', codigo: 1, monton: 1, pila: 1 };
    expect([...loQuePide('segmentos', dibujo).values()]).toEqual(['16 KiB', '9 KiB', '4 KiB']);
    expect([...loQuePide('paginas', dibujo).values()]).toEqual(['4 páginas', '3 páginas', '1 página']);
  });
});

describe('la cuenta', () => {
  it.for([
    ['una-suma-por-acceso', 'editor', 100, 'leer', ['límite < 49152 si', 'base + 65536', 'física 65636']],
    ['una-suma-por-acceso', 'editor', 49252, 'escribir', ['límite < 49152 no', 'base', 'excepción no']],
    ['con-paginas', 'dibujo', 9000, 'leer', ['página 2 808', 'marco 18 + 73728', 'física 74536']],
    ['con-paginas', 'dibujo', 17000, 'escribir', ['página 4 616', 'marco 30 + 122880', 'física 123496']],
    ['con-paginas', 'dibujo', 100, 'escribir', ['página 0 100', 'no deja escribir no', 'excepción no']],
    ['con-paginas', 'dibujo', 30000, 'leer', ['página 7 1328', 'línea 7 vacía no', 'excepción no']],
    ['libre', 'editor', 16484, 'leer', ['montón 100', 'límite < 6144 si', 'base + 75776', 'física 75876']],
    ['libre', 'editor', 49151, 'leer', ['pila − 1', 'límite ≤ 3072 si', 'final + 84992', 'física 84991']],
    ['libre', 'editor', 30000, 'leer', ['montón 13616', 'límite < 6144 no', 'base', 'excepción no']],
    ['libre', 'editor', 60000, 'leer', ['ningún segmento no', 'límite', 'base', 'excepción no']],
  ] as const)('«%s»: el %s pide la %i para %s', ([id, programa, direccion, operacion, cuenta]) => {
    expect(escrita(pedir(id, programa, direccion, operacion))).toEqual(cuenta);
  });

  it('sin límite se suma sin preguntar, y sale una dirección de otro', () => {
    expect(escrita(final(laOtra('sin-limite')))).toEqual([
      'sin límite',
      'base + 65536',
      'del reloj 114788 no',
    ]);
  });

  it('si la suma se sale de la RAM, se ve cuánto da', () => {
    const estado = pedirSinLimite(['editor', 'reloj', 'correo', 'juego'], 50_000);
    expect(escrita(estado)).toEqual(['sin límite', 'base + 212992', 'no existe 262992 no']);
  });

  it('sin límite no queda nada por escribir en su renglón, y con él, sí', () => {
    const [sinLimite] = cuentaDe(pedirSinLimite(['editor'], 100));
    expect(sinLimite).toMatchObject({ rotulo: 'sin límite', numero: '' });
    const [conLimite] = cuentaDe(partidaDe(motor, escena('una-suma-por-acceso')));
    expect(conLimite).toMatchObject({ numero: null });
  });

  it('se va escribiendo en el orden en que la hace la MMU', () => {
    const pasos = pasosDe(escena('una-suma-por-acceso')).slice(1, 5);
    expect(pasos.map(({ estado }) => escrita(estado).join(', '))).toEqual([
      'límite < 49152, base, física',
      'límite < 49152 si, base + 65536, física',
      'límite < 49152 si, base + 65536, física 65636',
      'límite < 49152, base, física',
    ]);
  });
});

describe('la RAM', () => {
  it('lo que tiene un programa seguido va junto, y no se pierde nada', () => {
    for (const { estado } of TODOS) {
      const juntas = rachas(estado.zonas);
      const suman = (algo: readonly { readonly mide: number }[]): number =>
        algo.reduce((suma, { mide }) => suma + mide, 0);
      const libre = suman(huecos(estado.zonas).map(({ tamano }) => ({ mide: tamano / KIB })));
      expect(suman(juntas) + libre).toBe((MEMORIA - SISTEMA) / KIB);
      juntas.slice(1).forEach(({ desde, programa }, anterior) => {
        const deAbajo = juntas[anterior];
        const pegadas = deAbajo !== undefined && deAbajo.desde + deAbajo.mide === desde;
        expect(pegadas && deAbajo.programa === programa).toBe(false);
      });
    }
  });

  it('dos números de la regla nunca se pisan, ni pisan la dirección a la que se llega', () => {
    for (const { estado } of TODOS) {
      const fisica = estado.acceso?.fisica ?? null;
      const marcas = marcasDeLaRegla(estado.zonas, fisica);
      const todas = [...marcas, ...(fisica === null ? [] : [fisica / KIB])].toSorted((a, b) => a - b);
      expect(todas[0]).toBe(0);
      expect(todas.at(-1)).toBe(256);
      todas.slice(1).forEach((marca, anterior) => {
        expect(marca - (todas[anterior] ?? 0)).toBeGreaterThanOrEqual(9);
      });
    }
  });

  it('con el espacio entero, el nombre no tapa ninguna de las tres partes', () => {
    for (const { estado } of TODOS.filter(({ estado: { esquema } }) => esquema === 'entero')) {
      for (const racha of rachas(estado.zonas)) {
        const nombre = sitioDelNombre(estado, racha);
        const partes = tramosDe(programaDe(estado, racha.programa)).map(({ desde, tamano }) => ({
          desde: racha.desde + desde / KIB,
          mide: tamano / KIB,
        }));
        expect(partes.filter((parte) => seTocan(parte, nombre))).toEqual([]);
      }
    }
  });
});

describe('el que no cabe', () => {
  it('se compara con los cuatro huecos en los que se ha probado', () => {
    const estado = final(escena('no-cabe'));
    expect(elQueNoCabe(estado, programaDe(estado, 'dibujo'))).toEqual({
      mide: 16,
      probado: [64, 119, 178, 241],
    });
    expect(elQueNoCabe(estado, programaDe(estado, 'mapa'))).toBeNull();
  });

  it('con páginas ha entrado, y no hay nada que comparar', () => {
    const estado = final(laOtra('no-cabe'));
    expect(elQueNoCabe(estado, programaDe(estado, 'dibujo'))).toBeNull();
  });
});

describe('de lo que ve un programa a la RAM', () => {
  it('sale una cinta por cada zona suya, y las dos puntas miden lo mismo', () => {
    for (const { estado } of TODOS) {
      for (const programa of estado.programas) {
        const suyas = cintas(estado, programa);
        expect(suyas).toHaveLength(estado.zonas.filter((zona) => zona.programa === programa.id).length);
        for (const { ve, esta } of suyas) {
          expect(ve.mide).toBe(esta.mide);
          expect(ve.desde + ve.mide).toBeLessThanOrEqual(ESPACIO / KIB);
        }
      }
    }
  });

  it('el hilo sale de la dirección pedida, y si se pasa por poco del final, de un poco más allá', () => {
    const hilo = (direccion: number): Hilo => {
      const { acceso } = pedir('una-suma-por-acceso', 'editor', direccion, 'leer');
      if (acceso === null) throw new Error('falta el acceso');
      return hiloDe(acceso);
    };
    expect(hilo(17 * KIB)).toEqual({ pide: 17, llega: 81, cortado: false });
    expect(hilo(ESPACIO + 100)).toEqual({ pide: 50, llega: null, cortado: true });
    expect(hilo(60 * KIB)).toEqual({ pide: 60, llega: null, cortado: true });
  });

  it('una dirección física cae en el trozo de alguien o en un hueco', () => {
    const estado = pedirSinLimite(['editor'], 60 * KIB);
    const { acceso, zonas } = estado;
    expect(acceso?.fisica).toBe(124 * KIB);
    expect(motor.examinar(estado, 'acceso')?.relaciones).toMatchObject([
      { hacia: 'mmu' },
      { hacia: 'hueco-112', explicacion: 'La suma ha caído donde no hay nada de nadie.' },
    ]);
    expect(enQueCae(zonas, 124 * KIB)).toBe('hueco-112');
    expect(enQueCae(zonas, 112 * KIB - 1)).toBe('editor/espacio');
    expect(enQueCae(zonas, MEMORIA)).toBeNull();
  });
});
