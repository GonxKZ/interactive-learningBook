import { describe, expect, it } from 'vitest';
import { mesaDeProtocolos } from './instrumento.ts';
import type { Configuracion, Estado } from './instrumento.ts';
import { BYTES_POR_LINEA } from './protocolo.ts';
import type { Acceso, Copia, Variable } from './protocolo.ts';

const { motor, escenarios } = mesaDeProtocolos;

const lee = (nucleo: number, variable = 0): Acceso => ({ nucleo, clase: 'lee', variable });
const escribe = (nucleo: number, variable = 0): Acceso => ({ nucleo, clase: 'escribe', variable });
const A: Variable = { nombre: 'a', byte: 0 };
const PEGADAS: readonly Variable[] = [A, { nombre: 'b', byte: 8 }];
const SEPARADAS: readonly Variable[] = [A, { nombre: 'b', byte: BYTES_POR_LINEA }];

const empezar = (cambio: Partial<Configuracion> = {}): Estado =>
  motor.iniciar({ nucleos: 2, variables: [A], lista: [], ...cambio });

/** El estado al que llevan los accesos y lo que se ha contado en el último. */
function tras(estado: Estado, ...accesos: readonly Acceso[]): { estado: Estado; contado: readonly string[] } {
  let actual = estado;
  let contado: readonly string[] = [];
  for (const acceso of accesos) {
    const paso = motor.reducir(actual, acceso);
    actual = paso.estado;
    contado = paso.sucesos.map((suceso) => motor.narrar(suceso).texto);
  }
  return { estado: actual, contado };
}

const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('lo que se cuenta de cada acceso', () => {
  it('en una línea que nadie tiene contesta la memoria, y los tres protocolos hacen lo mismo', () => {
    expect(tras(empezar(), escribe(0)).contado).toEqual([
      'El núcleo 0 escribe en `a`. En los tres, sale un GetM y contesta la memoria.',
    ]);
  });

  it('al leer lo que otro ha modificado, MSI y MESI pasan por la memoria y MOESI no', () => {
    expect(tras(empezar(), escribe(0), lee(1)).contado).toEqual([
      'El núcleo 1 lee `a`. En MSI y MESI, sale un GetS, contesta el núcleo 0 y la línea se escribe en la memoria.',
      'El núcleo 1 lee `a`. En MOESI, sale un GetS y contesta el núcleo 0.',
    ]);
  });

  it('al escribir en la línea que se acaba de leer a solas, solo MSI pide permiso', () => {
    expect(tras(empezar(), lee(0), escribe(0)).contado).toEqual([
      'El núcleo 0 escribe en `a`. En MSI, sale un GetM.',
      'El núcleo 0 escribe en `a`. En MESI y MOESI, pasa de E a M sin avisar a nadie.',
    ]);
  });

  it('un acierto no saca ningún mensaje', () => {
    expect(tras(empezar(), escribe(0), escribe(0)).contado).toEqual([
      'El núcleo 0 escribe en `a`. En los tres, acierta en su copia y no sale ningún mensaje.',
    ]);
  });

  it('dice cuántos núcleos pierden su copia', () => {
    const tresLectores = empezar({ nucleos: 4 });
    expect(tras(tresLectores, lee(0), lee(1), lee(2), escribe(0)).contado).toEqual([
      'El núcleo 0 escribe en `a`. En los tres, sale un GetM y los núcleos 1 y 2 pierden su copia.',
    ]);
    expect(tras(tresLectores, lee(0), lee(1), lee(2), lee(3), escribe(0)).contado).toEqual([
      'El núcleo 0 escribe en `a`. En los tres, sale un GetM y los núcleos 1, 2 y 3 pierden su copia.',
    ]);
  });

  it('avisa si el otro no había tocado el dato que se vuelve a pedir, y solo entonces', () => {
    const falsa = tras(empezar({ variables: PEGADAS }), escribe(0, 0), escribe(1, 1), escribe(0, 0));
    expect(falsa.contado).toEqual([
      'El núcleo 0 escribe en `a`. En los tres, sale un GetM, contesta el núcleo 1 y el núcleo 1 pierde su copia, aunque el otro no había tocado ese dato.',
    ]);
    expect(tras(empezar(), escribe(0), escribe(1), escribe(0)).contado).toEqual([
      'El núcleo 0 escribe en `a`. En los tres, sale un GetM, contesta el núcleo 1 y el núcleo 1 pierde su copia.',
    ]);
  });

  it('explica por qué no se puede hacer lo que no existe, y no cambia nada', () => {
    const estado = empezar();
    const paso = motor.reducir(estado, escribe(7, 3));
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'No hay ningún núcleo 7 con una variable número 3.',
    ]);
    expect(motor.describir(escribe(7, 3), estado)).toBe('El núcleo 7 escribe en `?`');
    expect(motor.describir(lee(1), estado)).toBe('El núcleo 1 lee `a`');
  });

  it('señala las piezas que han cambiado y ninguna más', () => {
    const estado = tras(empezar(), escribe(0)).estado;
    const [conMemoria, sinMemoria] = motor.reducir(estado, lee(1)).sucesos.map((s) => motor.narrar(s).piezas);
    const de = (protocolo: string, ...partes: readonly string[]) =>
      partes.map((parte) => `${protocolo}/${parte}`);
    const lineas = ['nucleo-0/linea-0', 'nucleo-1/linea-0'];
    expect(conMemoria).toEqual([
      ...de('msi', ...lineas, 'memoria/linea-0', 'cuentas'),
      ...de('mesi', ...lineas, 'memoria/linea-0', 'cuentas'),
    ]);
    expect(sinMemoria).toEqual(de('moesi', ...lineas, 'cuentas'));
    expect(motor.reducir(estado, lee(0)).sucesos.map((s) => motor.narrar(s).piezas)).toEqual([[]]);
  });
});

describe('la lista', () => {
  const lista = [escribe(0), lee(1)];

  it('avanza cuando ocurre lo que tocaba', () => {
    const { estado } = tras(empezar({ lista }), escribe(0));
    expect(motor.siguiente(estado)).toEqual(lee(1));
    expect(motor.siguiente(tras(estado, lee(1)).estado)).toBeNull();
  });

  it.each([escribe(1), lee(0), escribe(0, 1)])('espera si el lector cuela otro acceso: %j', (otro) => {
    const { estado } = tras(empezar({ lista, variables: PEGADAS }), otro);
    expect(motor.siguiente(estado)).toEqual(escribe(0));
  });
});

describe('las piezas', () => {
  const { estado } = tras(empezar({ variables: SEPARADAS }), escribe(0, 0), lee(1, 0), lee(0, 1));

  it('una línea dice su letra y lo que guarda, y solo las variables que caen en ella', () => {
    expect(valor(estado, 'mesi/nucleo-0/linea-0')).toBe('S, a = 1');
    expect(valor(estado, 'moesi/nucleo-0/linea-0')).toBe('O, a = 1');
    expect(valor(estado, 'mesi/nucleo-0/linea-1')).toBe('E, b = 0');
    expect(valor(estado, 'mesi/nucleo-1/linea-1')).toBe('I, vacía');
    const juntas = tras(empezar({ variables: PEGADAS }), escribe(0, 0), escribe(0, 1), escribe(0, 1)).estado;
    expect(valor(juntas, 'msi/nucleo-0/linea-0')).toBe('M, a = 1, b = 2');
  });

  it('una línea que no vale no se relaciona con la memoria, y las demás sí', () => {
    const relaciones = (id: string) =>
      motor.examinar(estado, id)?.relaciones.map(({ tipo, hacia }) => [tipo, hacia]);
    expect(relaciones('mesi/nucleo-1/linea-1')).toEqual([]);
    expect(relaciones('mesi/nucleo-0/linea-0')).toEqual([['copia', 'mesi/memoria/linea-0']]);
    expect(relaciones('moesi/nucleo-0/linea-0')).toEqual([['posee', 'moesi/memoria/linea-0']]);
  });

  it('la memoria está atrasada solo si algún núcleo tiene algo más nuevo', () => {
    const explica = (id: string) => motor.examinar(estado, id)?.explicacion;
    expect(explica('mesi/memoria/linea-0')).toContain('al día');
    expect(explica('moesi/memoria/linea-0')).toContain('atrasada');
    expect(explica('moesi/memoria/linea-1')).toContain('al día');
    expect(motor.examinar(tras(empezar(), escribe(0)).estado, 'mesi/memoria/linea-0')?.explicacion).toContain(
      'atrasada',
    );
  });

  it('las cuentas llevan cada una lo suyo', () => {
    const cuentas = (de: Estado, id: string) =>
      motor.examinar(de, id)?.cifras?.map(({ nombre, valor: cuanto }) => `${nombre}: ${cuanto}`);
    const { estado: final } = tras(
      empezar({ variables: PEGADAS }),
      ...[escribe(0, 0), escribe(1, 1), escribe(0, 0), lee(1, 0), lee(0, 0)],
    );
    expect(valor(final, 'mesi/cuentas')).toBe('4 peticiones');
    expect(cuentas(final, 'mesi/cuentas')).toEqual([
      'Copias invalidadas: 2',
      'Viajes de una caché a otra: 3',
      'Escrituras en memoria: 1',
      'Peticiones por compartición verdadera: 1',
      'Peticiones por compartición falsa: 1',
    ]);
    expect(valor(tras(empezar(), lee(0)).estado, 'mesi/cuentas')).toBe('1 petición');
  });

  it('cada protocolo contiene sus núcleos, la memoria y las cuentas', () => {
    expect(motor.piezas(estado)).toEqual(['msi', 'mesi', 'moesi']);
    expect(motor.examinar(estado, 'msi')).toMatchObject({
      valor: '3 estados',
      termino: 'coherencia-de-cache',
      partes: ['msi/nucleo-0', 'msi/nucleo-1', 'msi/memoria', 'msi/cuentas'],
    });
    expect(motor.examinar(estado, 'mesi')?.termino).toBe('protocolo-mesi');
    expect(motor.examinar(estado, 'mesi/nucleo-0/linea-0')?.termino).toBe('linea-de-cache');
    expect(motor.examinar(estado, 'msi/nucleo-1')).toMatchObject({
      nombre: 'Núcleo 1',
      valor: '2 líneas',
      partes: ['msi/nucleo-1/linea-0', 'msi/nucleo-1/linea-1'],
    });
    expect(valor(empezar(), 'msi/memoria')).toBe('1 línea');
  });

  it.each([
    'mosi',
    'msi/nucleo-2',
    'msi/nucleo-01',
    'msi/otro-nucleo-1',
    'msi/cuentas/linea-0',
    'msi/nucleo-0/linea-2',
    'msi/nucleo-0/linea-00',
    'msi/nucleo-0/otra-linea-0',
    'msi/nucleo-0/linea-0/a',
  ])('«%s» no existe', (id) => {
    expect(motor.examinar(estado, id)).toBeNull();
  });
});

describe('los invariantes notan un estado estropeado', () => {
  const [unSoloEscritor, copiasAlDia, mismoResultado] = motor.invariantes;
  const con = (...copias: readonly Copia[]): Estado => ({
    ...empezar(),
    sistemas: empezar().sistemas.map((sistema) => ({ ...sistema, lineas: [{ copias, memoria: [0] }] })),
  });
  const en = (estado: Copia['estado'], numero: number): Copia => ({ estado, valores: [numero] });

  it('dos que pueden escribir, o uno que escribe mientras otro lee', () => {
    expect(unSoloEscritor?.seCumple(con(en('M', 1), en('M', 1)))).toBe(false);
    expect(unSoloEscritor?.seCumple(con(en('E', 0), en('S', 0)))).toBe(false);
    expect(unSoloEscritor?.seCumple(con(en('M', 1), en('I', 0)))).toBe(true);
    expect(unSoloEscritor?.seCumple(con(en('O', 1), en('S', 1)))).toBe(true);
    expect(unSoloEscritor?.seCumple(con(en('E', 0)))).toBe(true);
  });

  it('una copia que se puede leer y se ha quedado vieja', () => {
    expect(copiasAlDia?.seCumple(con(en('S', 0), en('O', 1)))).toBe(false);
    expect(copiasAlDia?.seCumple(con(en('S', 1), en('S', 0)))).toBe(false);
    expect(copiasAlDia?.seCumple(con(en('I', 0), en('M', 1)))).toBe(true);
  });

  it('un protocolo que calcula otra cosa que los demás', () => {
    const estado = empezar();
    const [uno, ...otros] = estado.sistemas;
    const cambiado = uno === undefined ? [] : [{ ...uno, lineas: [{ copias: [], memoria: [9] }] }];
    expect(mismoResultado?.seCumple(estado)).toBe(true);
    expect(mismoResultado?.seCumple({ ...estado, sistemas: [...cambiado, ...otros] })).toBe(false);
  });

  it('basta con que falle una línea de un protocolo', () => {
    const estado = empezar({ variables: SEPARADAS });
    const [uno, ...otros] = estado.sistemas;
    const [primera] = uno?.lineas ?? [];
    if (uno === undefined || primera === undefined) throw new Error('Falta el primer sistema');
    const rota = { copias: [en('M', 1), en('M', 1)], memoria: [0] };
    expect(
      unSoloEscritor?.seCumple({ ...estado, sistemas: [{ ...uno, lineas: [primera, rota] }, ...otros] }),
    ).toBe(false);
  });
});

describe('las preguntas de las escenas', () => {
  const pregunta = (id: string) => escenarios.find((escena) => escena.id === id)?.prediccion;
  const final = (estado: Estado) => ({ estado, terminada: true });
  const contesta = (id: string, ...estados: readonly [Estado, ...Estado[]]): string | undefined => {
    const prediccion = pregunta(id);
    const [primero, segundo = estados[0]] = estados;
    if (prediccion === undefined) return undefined;
    const indice =
      prediccion.segun === 'las-dos-historias'
        ? prediccion.correcta([final(primero), final(segundo)])
        : prediccion.correcta([final(primero)]);
    return prediccion.opciones[indice];
  };

  it.each([
    [0, 'Ninguna'],
    [1, 'Una'],
    [4, 'Una'],
    [5, 'Cinco'],
    [9, 'Cinco'],
    [10, 'Diez'],
  ])(
    'MESI escribe la línea en la memoria cada vez que otro lee lo modificado: con %i, «%s»',
    (veces, opcion) => {
      const lista = Array.from({ length: veces }, () => [escribe(0), lee(1)]).flat();
      expect(contesta('uno-escribe-y-otro-lee', tras(empezar(), ...lista).estado)).toBe(opcion);
    },
  );

  it('la compartición falsa sale en la historia que la tiene', () => {
    const id = 'dos-contadores-a-turnos';
    const sumas = [escribe(0, 0), escribe(1, 1), escribe(0, 0)];
    const juntos = tras(empezar({ variables: PEGADAS }), ...sumas).estado;
    const separados = tras(empezar({ variables: SEPARADAS }), ...sumas).estado;
    expect(contesta(id, juntos, separados)).toBe('Solo con `b` en el byte 8');
    expect(contesta(id, separados, juntos)).toBe('Solo con `b` en el byte 64');
    expect(contesta(id, separados, separados)).toBe('En ninguna');
    expect(contesta(id, juntos, juntos)).toBe('En las dos');
  });
});
