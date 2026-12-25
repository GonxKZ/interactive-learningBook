import { describe, expect, it } from 'vitest';
import { mesaDelRenombrador } from '#dominio/instrumentos/ins-renombrador/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import {
  barraDe,
  CICLOS_A_LA_VISTA,
  desdeQueCiclo,
  enLaPuerta,
  hilosDe,
  hilosDeLosNombres,
  porDondeVa,
  queEspera,
  rayasDe,
  renombrada,
  situacionDe,
} from './geometria.ts';
import { viajes } from './viajes.ts';

function alEmpezar(escena: string, cambios: Partial<Configuracion> = {}): Estado {
  const una = mesaDelRenombrador.escenarios.find(({ id }) => id === escena);
  if (una === undefined) throw new Error(`No hay ninguna escena «${escena}»`);
  return motor.iniciar({ ...una.configuracion, ...cambios });
}

/** Sigue la historia hasta que se cumple algo, o hasta que se acaba. */
function hastaQue(estado: Estado, llega: (ahora: Estado) => boolean): Estado {
  let ahora = estado;
  while (!llega(ahora)) {
    const accion = motor.siguiente(ahora);
    if (accion === null) return ahora;
    ahora = motor.reducir(ahora, accion).estado;
  }
  return ahora;
}
const enElCiclo = (estado: Estado, ciclo: number): Estado =>
  hastaQue(estado, (ahora) => ahora.ciclo === ciclo);

const escrita = ({ programa, instrucciones, registros }: Estado, lugar: number): string => {
  const [instruccion, suya] = [programa[lugar], instrucciones[lugar]];
  if (instruccion === undefined || suya === undefined) throw new Error(`No hay instrucción ${lugar}`);
  return renombrada(instruccion, suya, registros)
    .map(({ texto, falta }) => (falta ? `${texto}?` : texto))
    .join('');
};

describe('lo que queda sin nombres', () => {
  it('se escribe como en la tabla del capítulo', () => {
    const estado = hastaQue(alEmpezar('dos-productos'), ({ instrucciones }) =>
      instrucciones.every(({ fase }) => fase !== 'fuera'),
    );
    const sinDudas = [0, 1, 2, 3, 4, 5].map((lugar) => escrita(estado, lugar).replaceAll('?', ''));
    expect(sinDudas).toEqual([
      'P5 = [P4]',
      'P6 = P5 × P3',
      '[P2] = P6',
      'P7 = [P4 + 8]',
      'P8 = P7 × P3',
      '[P2 + 8] = P8',
    ]);
  });

  it('señala los operandos que faltan, y antes de entrar no hay nada', () => {
    const estado = enElCiclo(alEmpezar('dos-productos'), 1);
    expect(escrita(estado, 1)).toBe('P6 = P5? × P3');
    expect(escrita(alEmpezar('dos-productos'), 0)).toBe('');
  });
});

describe('los ciclos', () => {
  it('la barra va del ciclo en que empieza al ciclo en que acaba', () => {
    const estado = enElCiclo(alEmpezar('dos-productos'), 2);
    // La primera carga empieza en el ciclo 1 y tarda cuatro.
    expect(barraDe(estado, 0)).toEqual({ desde: 1, hasta: 5 });
    expect(barraDe(estado, 1)).toBeNull();
  });

  it('cuando no caben, la regla se corre y las primeras barras se quedan fuera', () => {
    expect([desdeQueCiclo(0), desdeQueCiclo(12), desdeQueCiclo(20)]).toEqual([0, 0, 8]);
    expect(rayasDe(20)).toEqual([10, 15, 20]);
    // En los cantos, el número no cabe entero.
    expect([rayasDe(0), rayasDe(22)]).toEqual([
      [5, 10],
      [15, 20],
    ]);
    const estado = enElCiclo(
      alEmpezar('dos-bucles', { programa: alEmpezar('cuantos-bastan').programa, fisicos: 6 }),
      20,
    );
    expect(estado.ciclo).toBe(20);
    expect(barraDe(estado, 0)).toBeNull();
    const barras = estado.programa.flatMap((_, lugar) => barraDe(estado, lugar) ?? []);
    expect(barras.length).toBeGreaterThan(0);
    expect(
      barras.every(({ desde, hasta }) => desde >= 0 && desde < hasta && hasta <= CICLOS_A_LA_VISTA),
    ).toBe(true);
  });
});

describe('las que esperan', () => {
  it('con renombrado, un dato, y sin él, también el nombre', () => {
    const con = enElCiclo(alEmpezar('dos-productos'), 3);
    expect(queEspera(con, 1)).toBe('espera P5');
    const sin = enElCiclo(alEmpezar('dos-productos', { renombra: false }), 3);
    expect(queEspera(sin, 3)).toBe('espera el nombre');
    expect(hilosDe(sin).some(({ de, a }) => de === 'programa/4' && a === 'programa/3')).toBe(true);
  });

  it('la que apunta antes de leer se espera a sí misma', () => {
    const estado = enElCiclo(alEmpezar('la-tabla-antes-de-leer'), 4);
    expect(hilosDe(estado).map(({ de, a }) => `${de} ${a}`)).toContain('programa/2 registros/p6');
  });

  it('sin registros libres, la siguiente se queda en la puerta', () => {
    const estado = hastaQue(alEmpezar('pocos-registros'), (ahora) => enLaPuerta(ahora) !== null);
    expect(estado.libres).toEqual([]);
    expect(enLaPuerta(estado)).toBe(6);
    expect(enLaPuerta(alEmpezar('pocos-registros'))).toBeNull();
  });

  it('el programa va por la primera que no ha acabado', () => {
    expect(porDondeVa(alEmpezar('dos-productos'))).toBe(0);
    expect(porDondeVa(hastaQue(alEmpezar('dos-productos'), () => false))).toBe(5);
  });
});

describe('los nombres', () => {
  it('el hilo sube recto al cajón de encima y se tuerce para ir a otro', () => {
    const antes = hilosDeLosNombres(alEmpezar('dos-productos'));
    expect(antes.map(({ nombre, camino }) => `${nombre} ${camino}`)).toEqual([
      'rax M50 100V0',
      'rdx M150 100V0',
      'rsi M250 100V0',
      'rdi M350 100V0',
    ]);
    const [rax] = hilosDeLosNombres(motor.reducir(alEmpezar('dos-productos'), { tipo: 'entrar' }).estado);
    expect(rax).toMatchObject({ registro: 5, arriba: true, camino: 'M50 100C50 50 450 50 450 0' });
  });

  it('un registro está libre, con nombre o esperando a que lo suelten', () => {
    const { estado } = motor.reducir(alEmpezar('dos-productos'), { tipo: 'entrar' });
    expect([1, 5, 6].map((registro) => situacionDe(estado, registro))).toEqual([
      'por-soltar',
      'con-nombre',
      'libre',
    ]);
  });
});

describe('los viajes', () => {
  it('al entrar se busca, se coge un registro libre y se apunta', () => {
    const anterior = alEmpezar('dos-productos');
    const { estado, sucesos } = motor.reducir(anterior, { tipo: 'entrar' });
    expect(
      viajes({ sucesos, anterior, estado }).map(({ desde, hacia, que }) => `${desde} ${hacia} ${que}`),
    ).toEqual(['tabla/rdi programa/1 P4', 'libres programa/1 P5', 'programa/1 tabla/rax P5']);
  });

  it('al acabar una, su valor va a su registro, y al retirarse, suelta el que sustituyó', () => {
    const anterior = enElCiclo(alEmpezar('dos-productos'), 4);
    const { estado, sucesos } = motor.reducir(anterior, { tipo: 'ciclo' });
    expect(viajes({ sucesos, anterior, estado })).toContainEqual({
      desde: 'programa/1',
      hacia: 'registros/p5',
      que: '2',
      tramo: [0.45, 1],
    });
    const luego = motor.reducir(estado, { tipo: 'ciclo' });
    expect(viajes({ sucesos: luego.sucesos, anterior: estado, estado: luego.estado })).toContainEqual({
      desde: 'registros/p1',
      hacia: 'libres',
      que: 'P1',
      tramo: [0, 0.55],
    });
  });
});
