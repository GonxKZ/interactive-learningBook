import { describe, expect, it } from 'vitest';
import { todasLasPiezas } from '../comun/piezas.ts';
import { escenariosDeCoherencia } from './escenarios.ts';
import { motorDeCoherencia } from './motor.ts';
import { enPalabras, examinar, piezas } from './piezas.ts';
import { AJENOS, PROPIOS, estadosDe } from './tabla.ts';
import type { Protocolo } from './tabla.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const CONFIGURACION: Configuracion = {
  protocolo: 'mesi',
  variables: [
    { nombre: 'a', byte: 0 },
    { nombre: 'b', byte: 8 },
  ],
  programas: [
    [
      { tipo: 'sumar', variable: 0 },
      { tipo: 'leer', variable: 0 },
      { tipo: 'escribir', variable: 1, valor: 3 },
      { tipo: 'echar', variable: 0 },
    ],
    [{ tipo: 'sumar', variable: 1 }],
    [],
  ],
  turnos: [0, 1, 0, 0, 0],
  ritmo: 'mensaje',
};

const avanzar = (configuracion: Configuracion, pasos: number): Estado => {
  let estado = motorDeCoherencia.iniciar(configuracion);
  for (let i = 0; i < pasos; i += 1) {
    const accion: Accion | null = motorDeCoherencia.siguiente(estado);
    if (accion !== null) estado = motorDeCoherencia.reducir(estado, accion).estado;
  }
  return estado;
};

const valores = (estado: Estado, ...ids: readonly string[]): readonly (string | undefined)[] =>
  ids.map((id) => examinar(estado, id)?.valor);

describe('la línea', () => {
  it('se abre en sus variables y en lo que no usa nadie, que también viaja', () => {
    const estado = avanzar(CONFIGURACION, 3);
    expect(examinar(estado, 'nucleo-0/linea-0')).toMatchObject({
      valor: 'M',
      padre: 'nucleo-0',
      partes: ['nucleo-0/linea-0/dato-0', 'nucleo-0/linea-0/dato-1', 'nucleo-0/linea-0/resto'],
    });
    expect(
      valores(estado, 'nucleo-0/linea-0/dato-0', 'nucleo-0/linea-0/dato-1', 'nucleo-0/linea-0/resto'),
    ).toEqual(['1', '0', '48 bytes']);
  });

  it('es la misma pieza por el camino y al llegar: solo cambia dónde está', () => {
    // El núcleo 1 pide la línea que el 0 tiene en M: petición, y el 0 la manda.
    const deCamino = avanzar(CONFIGURACION, 5);
    const [mensaje] = examinar(deCamino, 'red')?.partes ?? [];
    expect(mensaje).toBe('mensaje-4');
    expect(examinar(deCamino, 'mensaje-4')).toMatchObject({
      nombre: 'Mensaje Datos',
      valor: 'línea 0, del núcleo 0 al núcleo 1',
      partes: ['nucleo-1/linea-0'],
    });
    expect(examinar(deCamino, 'nucleo-1/linea-0')).toMatchObject({ valor: 'de camino', padre: 'mensaje-4' });
    expect(examinar(deCamino, 'nucleo-1')?.partes).toEqual(['nucleo-1/programa']);
    expect(valores(deCamino, 'nucleo-1/linea-0/dato-0')).toEqual(['1']);
    const llegada = avanzar(CONFIGURACION, 6);
    expect(examinar(llegada, 'nucleo-1/linea-0')).toMatchObject({ valor: 'M', padre: 'nucleo-1' });
    expect(examinar(llegada, 'mensaje-4')).toBeNull();
  });

  it('la copia que ha perdido su dueño se queda con lo que valía, y se dice que ha caducado', () => {
    const estado = avanzar(CONFIGURACION, 6);
    expect(valores(estado, 'nucleo-0/linea-0', 'nucleo-0/linea-0/dato-1', 'nucleo-1/linea-0/dato-1')).toEqual(
      ['I, copia caducada', '0 (caducado)', '1'],
    );
    expect(valores(estado, 'memoria/linea-0', 'memoria/linea-0/dato-1')).toEqual([
      'responde de ella una caché, atrasada',
      '0 (caducado)',
    ]);
  });

  it('una línea que se echa sale de su caché y va a la memoria', () => {
    // Suma, suma del otro, lectura y escritura (tres pasos cada una) y PutM.
    const estado = avanzar(CONFIGURACION, 13);
    expect(estado.sistema.mensajes.map(({ clase }) => clase)).toEqual(['PutM']);
    expect(examinar(estado, 'nucleo-0/linea-0')).toMatchObject({ valor: 'de camino', padre: 'mensaje-9' });
    expect(valores(avanzar(CONFIGURACION, 14), 'nucleo-0/linea-0', 'memoria/linea-0')).toEqual([
      'no la tiene',
      'no la tiene nadie',
    ]);
  });
});

describe('el programa', () => {
  it('se lee en C y dice por dónde va', () => {
    const estado = avanzar(CONFIGURACION, 7);
    const pasos = [0, 1, 2, 3].map((i) => examinar(estado, `nucleo-0/programa/${i}`));
    expect(pasos.map((paso) => paso?.nombre)).toEqual([
      '`a++;`',
      '`r = a;`',
      '`b = 3;`',
      '`/* echa la línea de a */`',
    ]);
    expect(pasos.map((paso) => paso?.valor)).toEqual(['hecha', 'en marcha', 'pendiente', 'pendiente']);
    expect(valores(estado, 'nucleo-0', 'nucleo-0/programa', 'nucleo-1', 'nucleo-2')).toEqual([
      'esperando la línea',
      '2 de 4',
      'ha terminado',
      'ha terminado',
    ]);
    expect(examinar(estado, 'nucleo-2/programa')).toBeNull();
  });
});

describe('la tabla', () => {
  const escrita = (protocolo: Protocolo): readonly string[] =>
    estadosDe(protocolo).map(
      (estado) =>
        `${estado}: ${[...PROPIOS, ...AJENOS].map((columna) => enPalabras(protocolo, estado, columna)).join(' | ')}`,
    );

  it('se lee así', () => {
    expect(escrita('moesi')).toEqual([
      'M: La usa | La usa | Manda PutM con la línea | La manda a quien la pide y pasa a O | La manda a quien la pide y pasa a I',
      'O: La usa | Pide GetM y pasa a M | Manda PutO con la línea | La manda a quien la pide | La manda a quien la pide y pasa a I',
      'E: La usa | La usa y pasa a M | Manda PutE | La manda a quien la pide y a la memoria y pasa a S | La manda a quien la pide y pasa a I',
      'S: La usa | Pide GetM y pasa a M | La tira | Nada | Pasa a I',
      'I: Pide GetS y pasa a S, o a E si la memoria dice que es la única | Pide GetM y pasa a M | Nada | Nada | Nada',
    ]);
    expect(escrita('msi').at(-1)).toBe('I: Pide GetS y pasa a S | Pide GetM y pasa a M | Nada | Nada | Nada');
  });

  it('señala las casillas que se han usado en el último paso', () => {
    const usadas = (pasos: number): readonly string[] =>
      examinar(avanzar(CONFIGURACION, pasos), 'tabla')?.relaciones.map(({ hacia }) => hacia) ?? [];
    expect(usadas(0)).toEqual([]);
    // Al pedir, la del núcleo que quiere escribir; al oírlo, las de los otros dos.
    expect(usadas(4)).toEqual(['tabla/i/escribir']);
    expect(usadas(5)).toEqual(['tabla/m/getm', 'tabla/i/getm']);
  });
});

describe('el directorio', () => {
  it('sabe quién tiene cada línea', () => {
    const con: Configuracion = { ...CONFIGURACION, protocolo: 'directorio' };
    expect(valores(avanzar(con, 3), 'memoria/linea-0')).toEqual(['responde el núcleo 0, atrasada']);
    const compartida = avanzar({ ...con, turnos: [0, 1, 0, 0, 0] }, 12);
    expect(examinar(compartida, 'memoria/linea-0')).toMatchObject({
      valor: 'la tienen para leer los núcleos 0 y 1',
      relaciones: [{ hacia: 'nucleo-0/linea-0' }, { hacia: 'nucleo-1/linea-0' }],
    });
  });
});

describe('lo que no existe', () => {
  it.each([
    'nucleo-3',
    'nucleo-01',
    'nucleo-0/linea-1',
    'nucleo-0/linea-0/dato-0',
    'nucleo-0/programa/9',
    'nucleo-0/programa/01',
    'nucleo-0/nada',
    'nucleo-0/linea-0/dato-0/mas',
    'memoria/linea-1',
    'memoria/nada',
    'memoria/linea-0/dato-9',
    'memoria/linea-0/nada',
    'red/nada',
    'mensaje-1',
    'tabla/o',
    'tabla/m/nada',
    'nada',
    '',
  ])('«%s» no se puede examinar al empezar', (id) => {
    expect(examinar(motorDeCoherencia.iniciar(CONFIGURACION), id)).toBeNull();
  });
});

it('todas las piezas de todas las escenas, a mitad de la historia', async () => {
  const lista = escenariosDeCoherencia.flatMap(({ id, configuracion, comparar }) =>
    [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])].map((una, i) => {
      const estado = avanzar(una, 11);
      const suyas = [...todasLasPiezas({ piezas, examinar }, estado).values()].filter(
        ({ id: cual }) => !cual.startsWith('tabla/'),
      );
      return [
        `# ${id}${i === 0 ? '' : ', la otra historia'}`,
        ...suyas.map((pieza) => {
          const cifras = (pieza.cifras ?? []).map(({ nombre, valor }) => ` [${nombre}: ${valor}]`).join('');
          const flechas = pieza.relaciones.map(({ tipo, hacia }) => ` →${tipo} ${hacia}`).join('');
          return `${pieza.id} · ${pieza.nombre} · ${pieza.valor}${cifras}${flechas}\n    ${pieza.explicacion}`;
        }),
      ].join('\n');
    }),
  );
  await expect(`${lista.join('\n\n')}\n`).toMatchFileSnapshot('_pruebas/inventario.txt');
});
