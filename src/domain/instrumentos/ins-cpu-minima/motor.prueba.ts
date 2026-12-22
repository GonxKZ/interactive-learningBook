import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeLaCpuMinima } from './instrumento.ts';
import { desensamblar, ensamblar, MANDOS_SUELTOS } from './maquina.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

function dar(
  configuracion: Configuracion,
  acciones: readonly Accion[],
): { estado: Estado; textos: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (const accion of acciones) {
    const transicion = motor.reducir(estado, accion);
    ({ estado } = transicion);
    textos.push(...transicion.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
}

const SUMA: Configuracion = {
  memoria: ensamblar(['LOAD 10', 'ADD 11', 'STORE 12', 'HALT', 0, 0, 0, 0, 0, 0, 5, 3]),
};
const ciclo: Accion = { tipo: 'ciclo' };
const orden: Accion = { tipo: 'orden' };

describe('lo que cuenta la máquina', () => {
  it('dice en cada ciclo qué número ha viajado y adónde', () => {
    expect(dar(SUMA, [ciclo, ciclo, ciclo]).textos).toEqual([
      'La celda 0 contiene 26, que pasa al registro de instrucción y se lee «LOAD 10». El contador pasa a 1.',
      'La celda 10 contiene 5, que pasa al registro de dato.',
      'El acumulador copia el dato y pasa a valer 5.',
    ]);
  });

  it('un paso de una orden entera cuenta sus tres ciclos', () => {
    const { estado, textos } = dar(SUMA, [orden, orden, orden]);
    expect(textos).toHaveLength(9);
    expect(estado.maquina.memoria[12]).toBe(8);
    expect(textos.at(-1)).toBe('La celda 12 pasa a valer 8.');
  });

  it('al pararse dice por qué, y después no hace nada más', () => {
    const { estado, textos } = dar({ memoria: [0] }, [orden, ciclo]);
    expect(textos.slice(-2)).toEqual([
      'La orden es HALT, y la máquina se para.',
      'La máquina está parada. Para volver a empezar hay que arrancarla.',
    ]);
    expect(motor.siguiente(estado)).toBeNull();
    expect(dar({ memoria: [0xf0] }, [orden]).textos.at(-1)).toBe(
      'Ninguna orden tiene el código 15, y la máquina se para.',
    );
  });

  it('un salto condicional cuenta por qué salta o por qué no', () => {
    const programa = (dato: number): Configuracion => ({
      memoria: ensamblar(['LOAD 5', 'JZ 3', 0, 'HALT', 0, dato]),
    });
    expect(dar(programa(0), [orden, orden]).textos.at(-1)).toBe(
      'El acumulador es 0, así que el contador salta a 3.',
    );
    expect(dar(programa(4), [orden, orden]).textos.at(-1)).toBe(
      'El acumulador no es 0, así que se sigue por la orden siguiente.',
    );
  });
});

describe('lo que puede hacer el lector', () => {
  it('cambia una celda con la máquina en marcha', () => {
    const { estado, textos } = dar(SUMA, [orden, { tipo: 'escribe', celda: 11, valor: 9 }, orden]);
    expect(textos).toContain('Alguien pone un 9 en la celda 11.');
    expect(estado.maquina.acumulador).toBe(14);
  });

  it.each([
    [{ tipo: 'escribe', celda: 16, valor: 1 }, 'No hay ninguna celda 16. Van de la 0 a la 15.'],
    [{ tipo: 'escribe', celda: 3, valor: 256 }, 'En una celda caben números de 0 a 255, y 256 no cabe.'],
    [{ tipo: 'escribe', celda: 10, valor: 5 }, 'La celda 10 ya valía 5.'],
    [{ tipo: 'a-mano', mandos: MANDOS_SUELTOS }, 'Con todos los mandos sueltos no pasa nada.'],
  ] as const)('%j se rechaza y dice por qué', (accion, texto) => {
    const inicial = motor.iniciar(SUMA);
    const { estado, sucesos } = motor.reducir(inicial, accion);
    expect(estado).toBe(inicial);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([texto]);
  });

  it('en la escena a mano no hay unidad de control que valga', () => {
    const { textos } = dar({ memoria: [], aMano: true }, [ciclo]);
    expect(textos).toEqual(['Aquí no hay unidad de control. Los mandos los mueves tú.']);
  });
});

describe('las piezas', () => {
  it('una celda se puede leer como número y como orden', () => {
    const celda = motor.examinar(motor.iniciar(SUMA), 'memoria/celda-0');
    expect(celda?.valor).toBe('26');
    expect(celda?.explicacion).toContain(desensamblar(26));
  });

  it('el contador apunta a la celda de la que saldrá la próxima orden', () => {
    const { estado } = dar(SUMA, [ciclo]);
    expect(motor.examinar(estado, 'contador')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      'memoria/celda-1',
    ]);
  });
});

describe('la máquina se abre hasta las puertas', () => {
  const { estado } = dar(SUMA, [orden, ciclo, ciclo]);

  it('la ALU son ocho cifras, y cada cifra, diez NAND y un multiplexor', () => {
    const alu = motor.examinar(estado, 'alu');
    expect(alu?.valor).toBe('suma: sale 8');
    expect(alu?.partes).toHaveLength(8);
    const cifra = motor.examinar(estado, 'alu/cifra-0');
    expect(cifra?.partes).toHaveLength(11);
    expect(cifra?.explicacion).toBe(
      'Le entran un 1 del acumulador, un 1 del dato y ningún acarreo. Saca un 0 y se lleva una.',
    );
  });

  it('una NAND dice de dónde le llegan sus entradas y qué vale ahora', () => {
    const puerta = motor.examinar(estado, 'alu/cifra-1/suma');
    expect(puerta).toMatchObject({ nombre: 'NAND de la suma', padre: 'alu/cifra-1', valor: '0' });
    expect(puerta?.relaciones.map(({ hacia }) => hacia)).toEqual(['alu/cifra-1/elige']);
    expect(motor.examinar(estado, 'alu/cifra-0/acarreo')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      'alu/cifra-1',
    ]);
  });
});

describe('las escenas contestan lo que cuenta el capítulo', () => {
  it.each([
    ['dos-numeros', '12'],
    ['sumar-una-lista', 'LOAD 15'],
    ['sin-el-cero', 'Se escribe encima de su propio programa y no se para'],
  ])('%s: %s', (id, esperada) => {
    const escena = mesaDeLaCpuMinima.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(
      respuesta?.clase === 'respondida' ? escena?.prediccion?.opciones[respuesta.opcion] : respuesta,
    ).toBe(esperada);
  });

  it('a mano, la suma queda en la celda 12 en cinco ciclos', () => {
    const escena = mesaDeLaCpuMinima.escenarios.find(({ id }) => id === 'mando-a-mano');
    if (escena === undefined) throw new Error('falta la escena');
    let estado = motor.iniciar(escena.configuracion);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
      ({ estado } = motor.reducir(estado, accion));
    expect(estado.maquina.memoria[12]).toBe(8);
    expect(estado.maquina.ciclo).toBe(5);
  });

  it('siete por tres da veintiuno', () => {
    const escena = mesaDeLaCpuMinima.escenarios.find(({ id }) => id === 'siete-por-tres');
    const { estado } = dar(
      escena?.configuracion ?? SUMA,
      Array.from({ length: 24 }, () => orden),
    );
    expect(estado.maquina.memoria[13]).toBe(21);
    expect(estado.maquina.fase).toBe('parada');
  });
});
