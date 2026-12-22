import { describe, expect, it } from 'vitest';
import { mesaDeTornasol } from './instrumento.ts';
import type { Configuracion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDeTornasol;

const empezar = (cambio: Partial<Configuracion> = {}): Estado =>
  motor.iniciar({ prueba: 'dos-ceros', modelo: 'tso', barreras: [], ...cambio });

function tras(estado: Estado, ...ids: readonly string[]): { estado: Estado; contado: readonly string[] } {
  let actual = estado;
  let contado: readonly string[] = [];
  for (const pon of ids) {
    const paso = motor.reducir(actual, { pon });
    actual = paso.estado;
    contado = paso.sucesos.map((suceso) => motor.narrar(suceso).texto);
  }
  return { estado: actual, contado };
}

/** Lo que hace la mesa si nadie toca nada. */
function solo(estado: Estado): Estado {
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual))
    actual = motor.reducir(actual, accion).estado;
  return actual;
}

describe('lo que se cuenta al poner un acceso', () => {
  it('una escritura ocupa su lugar', () => {
    expect(tras(empezar(), '0.0').contado).toEqual(['`x = 1` ocupa el lugar 1 de la fila.']);
  });

  it('una lectura dice qué lee y a quién se adelanta', () => {
    expect(tras(empezar(), '0.1').contado).toEqual([
      '`r1 = y` ocupa el lugar 1 de la fila. Se adelanta a `x = 1`, que va antes en su programa. Lee 0, porque en la fila no hay todavía ninguna escritura a esa variable.',
    ]);
    expect(tras(empezar(), '0.0', '1.0', '0.1').contado).toEqual([
      '`r1 = y` ocupa el lugar 3 de la fila. Lee 1, de la escritura que ya está en la fila.',
    ]);
  });

  it('una lectura de la propia escritura la ve antes de que entre en la fila, y después también', () => {
    const suya = empezar({ prueba: 'cada-uno-la-suya' });
    expect(tras(suya, '0.1').contado).toEqual([
      '`r1 = x` ocupa el lugar 1 de la fila. Se adelanta a `x = 1`, que va antes en su programa. Lee 1, que es su propia escritura, aunque los demás todavía no la ven.',
    ]);
    expect(tras(suya, '0.0', '0.1').contado).toEqual([
      '`r1 = x` ocupa el lugar 2 de la fila. Lee 1, de la escritura que ya está en la fila.',
    ]);
  });

  it('dice por qué no se puede poner, y no cambia nada', () => {
    const estado = empezar({ modelo: 'sc' });
    expect(tras(estado, '0.1')).toEqual({
      estado,
      contado: ['`r1 = y` no se puede poner todavía: tiene que ir detrás de `x = 1`.'],
    });
    const largo = empezar({ prueba: 'cada-uno-la-suya', modelo: 'sc' });
    expect(tras(largo, '0.2').contado).toEqual([
      '`r2 = y` no se puede poner todavía: tiene que ir detrás de `x = 1` y `r1 = x`.',
    ]);
    const puesto = tras(estado, '0.0').estado;
    expect(tras(puesto, '0.0')).toEqual({ estado: puesto, contado: ['`x = 1` ya está en la fila.'] });
  });

  it.each([
    ['7.7', 'Ningún hilo tiene un acceso `7.7`.'],
    ['', 'Ningún hilo tiene un acceso sin número.'],
    ['0.0.0', 'Ningún hilo tiene un acceso `0.0.0`.'],
    ['x0.0', 'Ningún hilo tiene un acceso `x0.0`.'],
  ])('lo que no existe no se pone: «%s»', (id, contado) => {
    const estado = empezar();
    expect(tras(estado, id)).toEqual({ estado, contado: [contado] });
    expect(motor.describir({ pon: id }, estado)).toBe('Poner un acceso que no existe');
  });

  it('señala el acceso, la fila y, si ha leído algo, el resultado', () => {
    const piezas = (id: string) =>
      motor.reducir(empezar(), { pon: id }).sucesos.map((suceso) => motor.narrar(suceso).piezas);
    expect(piezas('0.0')).toEqual([['hilo-0/acceso-0', 'fila']]);
    expect(piezas('1.1')).toEqual([['hilo-1/acceso-1', 'fila', 'resultado']]);
  });

  it('describe la acción antes de hacerla', () => {
    expect(motor.describir({ pon: '1.0' }, empezar())).toBe('Poner `y = 1`, del hilo 1');
  });
});

describe('si nadie toca nada', () => {
  it('llega al resultado que se busca cuando el modelo lo permite', () => {
    expect(motor.examinar(solo(empezar()), 'resultado')?.valor).toBe('r1 = 0, r2 = 0');
  });

  it('sigue el orden de los programas cuando lo prohíbe', () => {
    expect(solo(empezar({ modelo: 'sc' })).fila).toEqual(['0.0', '0.1', '1.0', '1.1']);
  });

  it('acaba cuando todo está puesto', () => {
    expect(motor.siguiente(solo(empezar()))).toBeNull();
  });
});

describe('las piezas', () => {
  const alEmpezar = empezar({ modelo: 'sc', barreras: ['completa', null] });
  const despues = tras(alEmpezar, '0.0', '0.1').estado;

  it('los accesos dicen si se pueden poner, dónde están y qué han leído', () => {
    const valor = (estado: Estado, id: string) => motor.examinar(estado, id)?.valor;
    expect(valor(alEmpezar, 'hilo-0/acceso-0')).toBe('`x = 1`, se puede poner');
    expect(valor(alEmpezar, 'hilo-0/acceso-1')).toBe('`r1 = y`, atado');
    expect(valor(despues, 'hilo-0/acceso-0')).toBe('`x = 1`, lugar 1');
    expect(valor(despues, 'hilo-0/acceso-1')).toBe('`r1 = y`, lugar 2, lee 0');
  });

  it('un acceso atado espera a los que tienen que ir delante', () => {
    const pieza = motor.examinar(alEmpezar, 'hilo-0/acceso-1');
    expect(pieza?.relaciones).toEqual([
      {
        tipo: 'espera',
        hacia: 'hilo-0/acceso-0',
        explicacion: 'Con el modelo elegido, `r1 = y` no puede ir en la fila delante de `x = 1`.',
      },
    ]);
    expect(motor.examinar(despues, 'hilo-0/acceso-1')?.relaciones).toEqual([]);
  });

  it('al ponerse, un acceso pasa de su hilo a la fila', () => {
    expect(motor.examinar(alEmpezar, 'hilo-0')).toMatchObject({
      valor: 'le quedan 2',
      explicacion: 'Su programa es `x = 1` y `r1 = y`, por ese orden.',
      partes: ['hilo-0/barrera', 'hilo-0/acceso-0', 'hilo-0/acceso-1'],
    });
    expect(motor.examinar(alEmpezar, 'hilo-0/acceso-0')?.padre).toBe('hilo-0');
    expect(motor.examinar(alEmpezar, 'fila')).toMatchObject({ valor: 'vacía', partes: [] });
    expect(motor.examinar(despues, 'hilo-0')).toMatchObject({
      valor: 'todo puesto',
      partes: ['hilo-0/barrera'],
    });
    expect(motor.examinar(despues, 'hilo-0/acceso-0')?.padre).toBe('fila');
    expect(motor.examinar(despues, 'fila')).toMatchObject({
      valor: '`x = 1`, `r1 = y`',
      termino: 'consistencia-de-memoria',
      partes: ['hilo-0/acceso-0', 'hilo-0/acceso-1'],
    });
  });

  it('la barrera solo existe donde se ha puesto, y dice lo que ata', () => {
    const con = (barrera: 'completa' | 'lecturas' | 'escrituras') =>
      motor.examinar(empezar({ barreras: [barrera] }), 'hilo-0/barrera');
    expect(con('completa')).toMatchObject({ valor: 'completa', termino: 'barrera-de-memoria' });
    expect(con('lecturas')?.explicacion).toContain('lecturas de antes');
    expect(con('escrituras')?.explicacion).toContain('escrituras de antes');
    expect(motor.examinar(alEmpezar, 'hilo-1/barrera')).toBeNull();
    expect(motor.examinar(alEmpezar, 'hilo-1')?.partes).toEqual(['hilo-1/acceso-0', 'hilo-1/acceso-1']);
  });

  it('el resultado enseña lo leído, lo que falta y lo que se busca', () => {
    expect(motor.examinar(despues, 'resultado')).toMatchObject({
      valor: 'r1 = 0, r2 = ?',
      explicacion: 'Lo que ha leído cada hilo. Se busca r1 = 0 y r2 = 0.',
    });
  });

  it('las de primer nivel son los hilos, la fila y el resultado', () => {
    expect(motor.piezas(alEmpezar)).toEqual(['hilo-0', 'hilo-1', 'fila', 'resultado']);
  });

  it.each([
    'hilo-2',
    'hilo-0/acceso-2',
    'hilo-0/acceso-00',
    'hilo-0/otro-acceso-0',
    'un-hilo-0',
    'hilo-00',
    'filas',
  ])('«%s» no existe', (id) => {
    expect(motor.examinar(alEmpezar, id)).toBeNull();
  });
});

describe('los invariantes notan una fila mal hecha', () => {
  const [atados, porOrden] = motor.invariantes;
  const con = (
    modelo: Estado['modelo'],
    prueba: Configuracion['prueba'],
    ...fila: readonly string[]
  ): Estado => ({
    ...empezar({ modelo, prueba }),
    fila,
  });

  it('un acceso que se ha saltado a otro al que estaba atado', () => {
    expect(atados?.seCumple(con('sc', 'dos-ceros', '0.1', '0.0'))).toBe(false);
    expect(atados?.seCumple(con('sc', 'dos-ceros', '1.0', '1.1', '0.1'))).toBe(false);
    expect(atados?.seCumple(con('tso', 'dos-ceros', '0.1', '0.0'))).toBe(true);
  });

  it('dos escrituras cruzadas, que solo se admiten en RISC-V', () => {
    expect(porOrden?.seCumple(con('tso', 'aviso', '0.1', '0.0'))).toBe(false);
    expect(porOrden?.seCumple(con('debil', 'aviso', '0.1', '0.0'))).toBe(true);
    expect(porOrden?.seCumple(con('tso', 'aviso', '0.0', '1.0', '0.1'))).toBe(true);
    expect(porOrden?.seCumple(con('tso', 'aviso', '1.1', '1.0'))).toBe(true);
  });
});

describe('las preguntas de las escenas', () => {
  it.each([
    ['dos-ceros-con-barreras', 'No, en ninguna fila'],
    ['una-sola-barrera', 'Sí, en alguna'],
    ['aviso', 'En una de cada cuatro'],
    ['cada-uno-la-suya', 'Sí, en alguna'],
    ['cuatro', 'No, en ninguna fila'],
    ['misma-direccion', 'No, en ninguna fila'],
  ])('«%s»: %s', (id, respuesta) => {
    const escena = escenarios.find((una) => una.id === id);
    if (escena?.prediccion?.segun !== 'todas-las-historias') throw new Error(`Falta la pregunta de ${id}`);
    const finales: Estado[] = [];
    const recorrer = (estado: Estado): void => {
      const posibles = motor.alternativas?.(estado) ?? [];
      if (posibles.length === 0) finales.push(estado);
      for (const accion of posibles) recorrer(motor.reducir(estado, accion).estado);
    };
    recorrer(motor.iniciar(escena.configuracion));
    const [primero, ...resto] = finales.map((estado) => ({ estado, terminada: true }));
    if (primero === undefined) throw new Error('Ninguna historia acaba');
    expect(escena.prediccion.opciones[escena.prediccion.correcta([primero, ...resto])]).toBe(respuesta);
  });

  const prediccionDe = (id: string) => {
    const prediccion = escenarios.find((una) => una.id === id)?.prediccion;
    if (prediccion?.segun !== 'todas-las-historias') throw new Error(`Falta la pregunta de ${id}`);
    return prediccion;
  };
  const final = (estado: Estado) => ({ estado, terminada: true });
  const si = final(solo(empezar()));
  const no = final(solo(empezar({ modelo: 'sc' })));

  it('la explicación da la cuenta de las filas', () => {
    expect(prediccionDe('una-sola-barrera').explicacion([si, no, no])).toContain(
      'El resultado sale en 1 de las 3 filas que deja formar el modelo.',
    );
    expect(prediccionDe('aviso').explicacion([si, si, no, no, no])).toContain('En 2 de 5.');
  });

  it('la del aviso distingue una fila, la cuarta parte, la mitad y casi todas', () => {
    const { correcta } = prediccionDe('aviso');
    expect(correcta([si, no, no, no])).toBe(0);
    expect(correcta([si, si, no, no, no, no, no, no])).toBe(1);
    expect(correcta([si, si, no, no, no])).toBe(2);
    expect(correcta([si, si, no, no])).toBe(2);
    expect(correcta([si, si, si, no, no])).toBe(3);
    expect(correcta([si, si, si, no])).toBe(3);
  });
});
