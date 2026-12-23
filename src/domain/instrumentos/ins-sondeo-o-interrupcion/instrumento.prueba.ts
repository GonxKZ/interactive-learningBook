import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDeAvisos } from './instrumento.ts';
import { iniciar } from './maquina.ts';
import type { Configuracion, Estado, Hecho } from './maquina.ts';
import { examinar } from './piezas.ts';
import { contarHecho, describirPaso, enMicrosegundos } from './textos.ts';

const { motor, escenarios } = mesaDeAvisos;

const escena = (id: string): (typeof escenarios)[number] => {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
};

function tras(configuracion: Configuracion, pasos: number): { estado: Estado; textos: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let paso = 0; paso < pasos; paso += 1) {
    const siguiente = motor.reducir(estado, { tipo: 'paso' });
    textos.push(...siguiente.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = siguiente.estado;
  }
  return { estado, textos };
}

probarMesa(mesaDeAvisos);

describe('las escenas', () => {
  it('están la que cita el capítulo y la libre', () => {
    expect(escenarios.map(({ id }) => id)).toEqual(expect.arrayContaining(['avalancha', 'libre']));
  });

  it.each([
    ['de-tarde-en-tarde', 2, 'los programas corren el 0 % del tiempo'],
    ['avalancha', 1, 'El 25 %'],
    ['agrupar-los-avisos', 0, 'espera a los otros tres'],
  ])('«%s» se contesta con la opción %i', (id, opcion, trozo) => {
    const respuesta = responderEscena(motor, escena(id));
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(trozo);
  });

  type Cifras = Partial<Pick<Estado, 'ahora' | 'llegados' | 'tratados' | 'perdidos'>> & {
    readonly calcular?: number;
  };
  const final = ({ calcular = 0, ...cifras }: Cifras): Final<Estado> => {
    const estado = iniciar({ estrategia: 'interrupcion', cada: 4 });
    return { estado: { ...estado, ...cifras, tiempo: { ...estado.tiempo, calcular } }, terminada: true };
  };

  it.each([
    ['de-tarde-en-tarde', {}, { ahora: 100, calcular: 76 }, 0],
    ['de-tarde-en-tarde', {}, { ahora: 100, calcular: 75 }, 1],
    ['avalancha', {}, { ahora: 80, calcular: 9 }, 0],
    ['avalancha', {}, { ahora: 80, calcular: 10 }, 1],
    ['avalancha', {}, { ahora: 80, calcular: 29 }, 1],
    ['avalancha', {}, { ahora: 80, calcular: 30 }, 2],
    ['agrupar-los-avisos', { perdidos: 1 }, { perdidos: 2 }, 1],
    ['agrupar-los-avisos', { calcular: 2 }, { calcular: 1 }, 2],
    ['agrupar-los-avisos', { perdidos: 1, calcular: 2 }, { perdidos: 1, calcular: 2 }, 0],
  ] as const)('«%s» con otros finales tendría otra respuesta: %j y %j, la %i', (id, una, otra, opcion) => {
    const { prediccion } = escena(id);
    if (prediccion?.segun !== 'las-dos-historias') throw new Error(`«${id}» no compara dos historias`);
    expect(prediccion.correcta([final(una), final(otra)])).toBe(opcion);
  });
});

describe('lo que se cuenta', () => {
  it('sigue un paquete desde que llega hasta que se trata', () => {
    expect(tras({ estrategia: 'interrupcion', cada: 5 }, 4).textos).toEqual([
      'Los programas corren 1,25 µs. Llega 1 paquete.',
      'El aparato interrumpe. Atenderlo cuesta 1 µs, y el núcleo recoge 1 paquete.',
      'El núcleo trata un paquete en 0,5 µs. Llega 1 paquete.',
      'El aparato interrumpe. Atenderlo cuesta 1 µs, y el núcleo recoge 1 paquete. Llega 1 paquete.',
    ]);
  });

  const hecho: Hecho = { tarea: 'entrar', cuanto: 4, paquetes: 0, llegadas: 0, perdidas: 0, cede: false };
  it.each([
    [
      { ...hecho, llegadas: 1, perdidas: 1 },
      'no tiene dónde guardar más paquetes. Llega 1 paquete y no cabe.',
    ],
    [{ ...hecho, llegadas: 2, perdidas: 2 }, 'Llegan 2 paquetes y no caben.'],
    [{ ...hecho, llegadas: 3, perdidas: 1 }, 'Llegan 3 paquetes y uno no cabe.'],
    [{ ...hecho, llegadas: 3, perdidas: 2 }, 'Llegan 3 paquetes y 2 no caben.'],
    [
      { ...hecho, tarea: 'preguntar', cuanto: 1 },
      'El núcleo pregunta al aparato durante 0,25 µs y no hay nada.',
    ],
    [{ ...hecho, tarea: 'preguntar', cuanto: 3, paquetes: 2 }, 'durante 0,75 µs y recoge 2 paquetes.'],
    [{ ...hecho, tarea: 'tratar', cuanto: 1 }, 'Se acaba el tiempo con un paquete a medias.'],
    [{ ...hecho, tarea: 'calcular', cede: true }, 'cede el procesador. Los programas corren 1 µs.'],
    [{ ...hecho, cuanto: 0 }, 'Ya se ha acabado el tiempo.'],
  ] as const)('%j', (suceso, trozo) => {
    expect(contarHecho(suceso)).toContain(trozo);
  });

  it('antes de cada paso dice qué va a pasar', () => {
    const anuncios = (configuracion: Configuracion, pasos: readonly number[]): readonly string[] =>
      pasos.map((paso) => describirPaso(tras(configuracion, paso).estado));
    expect(anuncios({ estrategia: 'mezcla', cada: 2 }, [0, 1, 2, 3, 7])).toEqual([
      'Corren los programas',
      'El aparato interrumpe',
      'El núcleo trata un paquete',
      'El núcleo pregunta al aparato',
      'El núcleo cede el procesador',
    ]);
  });

  it('los ratos se leen en microsegundos', () => {
    expect([0, 1, 2, 3, 4, 50].map(enMicrosegundos)).toEqual([
      '0 µs',
      '0,25 µs',
      '0,5 µs',
      '0,75 µs',
      '1 µs',
      '12,5 µs',
    ]);
  });
});

describe('las piezas', () => {
  const valor = (estado: Estado, id: string): string | undefined => examinar(estado, id)?.valor;

  it('dicen cómo está todo en mitad de una partida', () => {
    const { estado } = tras({ estrategia: 'interrupcion', cada: 5 }, 3);
    expect(valor(estado, 'aparato')).toBe('llega un paquete cada 1,25 µs');
    expect(valor(estado, 'aparato/cola')).toBe('1 de 8');
    expect(valor(estado, 'aparato/avisos')).toBe('está avisando');
    expect(valor(estado, 'procesador')).toBe('el aparato interrumpe');
    expect(valor(estado, 'nucleo')).toBe('ha tratado 1 paquete');
    expect(valor(estado, 'nucleo/cola')).toBe('0 de 8');
    expect(valor(estado, 'programas')).toBe('han corrido el 45 % del tiempo');
    expect(examinar(estado, 'otra-cosa')).toBeNull();
  });

  it('los avisos están como diga la estrategia', () => {
    expect(valor(tras({ estrategia: 'sondeo', cada: 8 }, 1).estado, 'aparato/avisos')).toBe(
      'apagados siempre',
    );
    expect(valor(tras({ estrategia: 'mezcla', cada: 2 }, 2).estado, 'aparato/avisos')).toBe(
      'apagados mientras el núcleo pregunte',
    );
    expect(valor(tras({ estrategia: 'interrupcion', cada: 8 }, 0).estado, 'aparato/avisos')).toBe(
      'encendidos',
    );
  });

  it('dicen cuándo les toca a los programas, que depende de la estrategia', () => {
    const porQue = (configuracion: Configuracion): string | undefined =>
      examinar(tras(configuracion, 3).estado, 'programas')?.relaciones[0]?.explicacion;
    expect(porQue({ estrategia: 'mezcla', cada: 2 })).toContain('gasta su cupo');
    expect(porQue({ estrategia: 'interrupcion', cada: 2 })).toContain('nada pendiente');
  });

  it('al empezar no hay ningún porcentaje raro, y al acabar se dice', () => {
    const configuracion: Configuracion = { estrategia: 'interrupcion', cada: 8 };
    expect(valor(tras(configuracion, 0).estado, 'programas')).toBe('han corrido el 0 % del tiempo');
    expect(valor(tras(configuracion, 200).estado, 'procesador')).toBe('fin de la partida');
  });
});
