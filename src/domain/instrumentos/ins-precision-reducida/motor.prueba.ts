import { describe, expect, it } from 'vitest';
import { mesaDeLaPrecision } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const OCHO: Configuracion = {
  valores: '0,5; 0,031; 0,0042; 0,27; 9000; 0,12; 0,018; 0,66',
  formato: 'e4m3',
  escalar: true,
  deCuantos: 8,
};
/** Los cuatro números de `formatos.c`, el programa del capítulo. */
const DEL_PROGRAMA = { valores: '0,1; 1000,5; 70000; 1e-8', escalar: false } as const;
const AVANZAR: Accion = { tipo: 'avanzar' };

const empezar = (cambios: Partial<Configuracion> = {}): Estado => motor.iniciar({ ...OCHO, ...cambios });
const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((antes, accion) => motor.reducir(antes, accion).estado, estado);
const contado = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

function seguir(estado: Estado): { readonly estado: Estado; readonly textos: readonly string[] } {
  const textos: string[] = [];
  let ahora = estado;
  for (let accion = motor.siguiente(ahora); accion !== null; accion = motor.siguiente(ahora)) {
    const paso = motor.reducir(ahora, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ahora = paso.estado;
  }
  return { estado: ahora, textos };
}

const acabar = (cambios: Partial<Configuracion> = {}): Estado => seguir(empezar(cambios)).estado;
const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;
const cifra = (estado: Estado, id: string, nombre: string): string | undefined =>
  motor.examinar(estado, id)?.cifras?.find((una) => una.nombre === nombre)?.valor;
const guardados = (estado: Estado): readonly (string | undefined)[] =>
  Array.from({ length: 8 }, (_, lugar) => valor(estado, `valor-${String(lugar + 1)}`));

describe('un valor enorme en un solo grupo', () => {
  it('la escala lleva el mayor al límite y los pequeños se quedan en cero', () => {
    const { estado, textos } = seguir(empezar());
    expect(textos[0]).toBe(
      'El mayor del grupo es 9000. Para llevarlo a 448, que es el mayor número de E4M3, se divide todo entre 20,0893.',
    );
    expect(textos[3]).toBe(
      '0,0042 entre 20,0893 es 0,000209067. No llega a la mitad del menor número de E4M3 y se convierte en 0.',
    );
    expect(valor(estado, 'valor-5')).toBe('9000');
    expect(valor(estado, 'valor-3')).toBe('0');
    expect(valor(estado, 'valor-7')).toBe('0');
    expect(textos.at(-1)).toBe(
      'De 8 valores, 2 se han convertido en 0. De los demás, el que peor queda es 0,031, con un error del 26,6 %.',
    );
  });

  it('en grupos de cuatro, el enorme solo estropea a los suyos', () => {
    const uno = guardados(acabar({ deCuantos: 4 }));
    expect(uno[2]).not.toBe('0');
    expect(uno[6]).toBe('0');
  });

  it('todas las escalas se buscan en el mismo paso, y así las historias van a la par', () => {
    const paso = motor.reducir(empezar({ deCuantos: 4 }), AVANZAR);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso))).toEqual([
      { texto: 'En el grupo 1, el mayor es 0,5 y la escala, 0,00111607.', piezas: ['escala-1'] },
      { texto: 'En el grupo 2, el mayor es 9000 y la escala, 20,0893.', piezas: ['escala-2'] },
    ]);
    for (const deCuantos of [1, 3, 8]) expect(acabar({ deCuantos }).hechos).toBe(10);
    expect(acabar({ escalar: false }).hechos).toBe(10);
  });

  it('cada grupo tiene su escala y lleva dentro sus valores', () => {
    const estado = acabar({ deCuantos: 3 });
    expect(motor.piezas(estado)).toEqual(['grupo-1', 'grupo-2', 'grupo-3', 'balance']);
    expect(motor.examinar(estado, 'grupo-3')?.partes).toEqual(['escala-3', 'valor-7', 'valor-8']);
    expect(motor.examinar(estado, 'valor-7')?.padre).toBe('grupo-3');
    expect(valor(estado, 'escala-1')).toBe('0,00111607');
  });

  it('un grupo de ceros no se escala', () => {
    const { textos } = seguir(empezar({ valores: '0; 0', deCuantos: 2 }));
    expect(textos).toEqual([
      'En el grupo solo hay ceros, así que la escala se queda en 1.',
      '0 es un número de todos los formatos y se guarda sin error.',
      '0 es un número de todos los formatos y se guarda sin error.',
      'Los 2 valores se han guardado sin ningún error.',
    ]);
  });
});

describe('sin escala, los formatos hacen lo mismo que el programa en C', () => {
  it.each<[Configuracion['formato'], readonly string[]]>([
    ['binary16', ['0,0999756', '1000,5', '+∞', '0']],
    ['bfloat16', ['0,100098', '1000', '70\u202F144', '1,00117 · 10⁻⁸']],
  ])('%s', (formato, esperados) => {
    expect(guardados(acabar({ ...DEL_PROGRAMA, formato })).slice(0, 4)).toEqual(esperados);
  });

  it('lo que pasa del mayor número es un infinito, o un NaN si el formato no los tiene', () => {
    const grandes = { valores: '500; -500', escalar: false } as const;
    expect(guardados(acabar(grandes)).slice(0, 2)).toEqual(['`NaN`', '`NaN`']);
    const cincoDos = { valores: '70000; -70000', escalar: false, formato: 'e5m2' } as const;
    const { estado, textos } = seguir(empezar(cincoDos));
    expect(guardados(estado).slice(0, 2)).toEqual(['+∞', '−∞']);
    expect(textos).toEqual([
      'Sin escala, cada valor va al formato tal como está.',
      '70\u202F000 pasa de 57\u202F344, el mayor número de E5M2, y se guarda como +∞.',
      '−70\u202F000 pasa de 57\u202F344, el mayor número de E5M2, y se guarda como −∞.',
      'De 2 valores, 2 se han salido del formato.',
    ]);
  });

  it('no hay piezas de escala', () => {
    const estado = acabar({ ...DEL_PROGRAMA, formato: 'binary16', deCuantos: 4 });
    expect(motor.examinar(estado, 'grupo-1')?.partes).toEqual(['valor-1', 'valor-2', 'valor-3', 'valor-4']);
    expect(motor.examinar(estado, 'escala-1')).toBeNull();
  });
});

describe('cada valor', () => {
  it('cuenta por dónde ha pasado', () => {
    const estado = hacer(empezar(), AVANZAR, AVANZAR);
    expect(valor(estado, 'valor-1')).toBe('0,51008');
    expect(cifra(estado, 'valor-1', 'Escrito')).toBe('0,5');
    expect(cifra(estado, 'valor-1', 'Partido por la escala')).toBe('0,0248889');
    expect(cifra(estado, 'valor-1', 'En E4M3')).toBe('0,0253906');
    expect(cifra(estado, 'valor-1', 'Bits')).toBe('0 0001 101');
    expect(cifra(estado, 'valor-1', 'Error relativo')).toBe('2,02 %');
  });

  it('antes de su turno está como se escribió', () => {
    const estado = hacer(empezar(), AVANZAR);
    expect(valor(estado, 'valor-1')).toBe('0,5');
    expect(cifra(estado, 'valor-1', 'Bits')).toBeUndefined();
  });

  it('un cero o uno que se sale no tienen error relativo', () => {
    const estado = acabar({ valores: '0; 500', escalar: false });
    expect(cifra(estado, 'valor-1', 'Error relativo')).toBeUndefined();
    expect(cifra(estado, 'valor-2', 'Error relativo')).toBeUndefined();
  });
});

describe('lo que puede hacer el lector', () => {
  it('cambiar los grupos, el formato o la escala vuelve a empezar', () => {
    const aMedias = hacer(empezar(), AVANZAR, AVANZAR, AVANZAR);
    expect(contado(aMedias, { tipo: 'agrupar', deCuantos: 4 })).toEqual([
      'Ahora hay 2 grupos y cada uno tendrá su escala. Falta guardar los valores.',
    ]);
    expect(contado(aMedias, { tipo: 'agrupar', deCuantos: 8 })).toEqual([
      'Ahora hay un solo grupo, con una escala para todos. Falta guardar los valores.',
    ]);
    expect(contado(aMedias, { tipo: 'formato', cual: 'bfloat16' })).toEqual([
      'Ahora se guarda en bfloat16, que llega hasta 3,38953 · 10³⁸. Falta guardar los valores.',
    ]);
    expect(contado(aMedias, { tipo: 'escalar', si: false })).toEqual([
      'Los valores se van a guardar tal como están, sin dividirlos antes. Falta guardar los valores.',
    ]);
    expect(contado(aMedias, { tipo: 'escalar', si: true })).toEqual([
      'Cada grupo se va a dividir antes entre su escala. Falta guardar los valores.',
    ]);
    expect(hacer(aMedias, { tipo: 'agrupar', deCuantos: 8 })).toEqual(empezar());
  });

  it('sin escala, los grupos no cambian nada y se dice', () => {
    expect(contado(empezar({ escalar: false }), { tipo: 'agrupar', deCuantos: 4 })).toEqual([
      'Ahora hay 2 grupos, pero sin escala no cambia lo que se guarda. Falta guardar los valores.',
    ]);
  });

  it('escribir otra lista', () => {
    const estado = hacer(empezar(), { tipo: 'escribir', texto: '1; 2; 3' });
    expect(motor.examinar(estado, 'grupo-1')?.partes).toEqual(['escala-1', 'valor-1', 'valor-2', 'valor-3']);
    expect(contado(empezar(), { tipo: 'escribir', texto: '1; 2; 3' })).toEqual([
      'Hay 3 valores nuevos. Falta guardarlos.',
    ]);
  });

  it('explica lo que no procede y no toca nada', () => {
    const estado = empezar();
    for (const [accion, texto] of [
      [{ tipo: 'agrupar', deCuantos: 0 }, 'Un grupo puede tener entre 1 y 16 valores.'],
      [{ tipo: 'agrupar', deCuantos: 2.5 }, 'Un grupo puede tener entre 1 y 16 valores.'],
      [{ tipo: 'escribir', texto: '1' }, 'Escribe entre 2 y 16 números, separados con punto y coma.'],
    ] satisfies readonly (readonly [Accion, string])[]) {
      expect(contado(estado, accion)).toEqual([texto]);
      expect(motor.reducir(estado, accion).estado).toBe(estado);
    }
    expect(contado(acabar(), AVANZAR)).toEqual([
      'Ya está todo guardado. Cambia los grupos, el formato o los valores.',
    ]);
  });

  it('una configuración que no se puede leer deja la mesa vacía', () => {
    const estado = empezar({ valores: 'patata', deCuantos: 99 });
    expect(motor.piezas(estado)).toEqual([]);
    expect(motor.siguiente(estado)).toBeNull();
    expect(contado(estado, AVANZAR)).toEqual(['No hay ningún valor. Escribe una lista para empezar.']);
  });
});

describe('cómo se describe cada acción', () => {
  it('avanzar dice qué toca', () => {
    let estado = empezar({ valores: '1; 2', deCuantos: 1 });
    const nombres: string[] = [];
    for (let vuelta = 0; vuelta < 5; vuelta += 1) {
      nombres.push(motor.describir(AVANZAR, estado));
      estado = hacer(estado, AVANZAR);
    }
    expect(nombres).toEqual([
      'Buscar la escala de cada grupo',
      'Guardar 1',
      'Guardar 2',
      'Comparar lo guardado con lo escrito',
      'Seguir',
    ]);
  });

  it('sin escala, el primer paso solo da la salida', () => {
    expect(motor.describir(AVANZAR, empezar({ escalar: false }))).toBe('Empezar a guardar');
  });

  it.each<[Accion, string]>([
    [{ tipo: 'agrupar', deCuantos: 4 }, 'Hacer grupos de 4'],
    [{ tipo: 'agrupar', deCuantos: 1 }, 'Dar una escala a cada valor'],
    [{ tipo: 'formato', cual: 'e5m2' }, 'Guardar en E5M2'],
    [{ tipo: 'escalar', si: true }, 'Escalar cada grupo'],
    [{ tipo: 'escalar', si: false }, 'Guardar sin escalar'],
    [{ tipo: 'escribir', texto: '1; 2' }, 'Cambiar los valores'],
  ])('%o', (accion, esperado) => {
    expect(motor.describir(accion, empezar())).toBe(esperado);
  });
});

describe('las piezas que no existen', () => {
  it.each(['grupo-0', 'grupo-2', 'escala-2', 'valor-9', 'valor-01', 'balance', 'nada'])('%s', (id) => {
    expect(motor.examinar(empezar(), id)).toBeNull();
  });
});

describe('las escenas', () => {
  it.each(mesaDeLaPrecision.escenarios.filter(({ prediccion }) => prediccion !== undefined))(
    'la respuesta de $id está entre las opciones',
    ({ prediccion, configuracion, comparar }) => {
      const primero = { estado: acabar(configuracion), terminada: true };
      const segundo = { estado: acabar(comparar?.configuracion ?? configuracion), terminada: true };
      if (prediccion?.segun !== 'las-dos-historias')
        throw new Error('Las que preguntan comparan dos historias');
      expect(prediccion.opciones[prediccion.correcta([primero, segundo])]).toBeDefined();
      expect(prediccion.explicacion([primero, segundo])).not.toMatch(/undefined|null/u);
    },
  );
});

/** Lo que se lee de una pieza, en textos. */
const leer = (estado: Estado, id: string) => {
  const pieza = motor.examinar(estado, id);
  return (
    pieza && {
      nombre: pieza.nombre,
      valor: pieza.valor,
      explicacion: pieza.explicacion,
      cifras: pieza.cifras?.map((una) => `${una.nombre}: ${una.valor}`) ?? [],
      relaciones: pieza.relaciones.map(({ tipo, hacia, explicacion }) => `${tipo} ${hacia}: ${explicacion}`),
    }
  );
};

describe('lo que se lee en cada pieza', () => {
  it('un grupo, con escala y sin ella', () => {
    expect(leer(empezar({ deCuantos: 7 }), 'grupo-1')).toEqual({
      nombre: 'El grupo 1',
      valor: '7 valores',
      explicacion:
        'Los valores que comparten escala. El mayor de ellos decide cuánta precisión les queda a los demás.',
      cifras: [],
      relaciones: [],
    });
    expect(leer(empezar({ deCuantos: 7, escalar: false }), 'grupo-2')).toMatchObject({
      valor: 'un valor',
      explicacion:
        'Los valores que irían juntos si hubiera escala. Sin ella, cada uno se guarda por su cuenta.',
    });
  });

  it('una escala, antes y después de calcularla', () => {
    expect(leer(empezar(), 'escala-1')).toEqual({
      nombre: 'La escala',
      valor: 'sin calcular',
      explicacion:
        'El número entre el que se divide todo el grupo para que el mayor llegue justo al límite del formato. Se guarda aparte, porque hace falta para deshacer la cuenta.',
      cifras: [],
      relaciones: ['controla grupo-1: Todos los valores del grupo se dividen entre ella.'],
    });
    expect(leer(hacer(empezar(), AVANZAR), 'escala-1')).toMatchObject({
      valor: '20,0893',
      cifras: ['El mayor del grupo: 9000'],
    });
    expect(motor.examinar(empezar(), 'escala-1')?.padre).toBe('grupo-1');
  });

  it('un valor escrito, uno guardado y uno perdido', () => {
    expect(leer(empezar(), 'valor-1')).toEqual({
      nombre: 'El valor 1',
      valor: '0,5',
      explicacion: 'Todavía está como se escribió, con todas sus cifras.',
      cifras: [],
      relaciones: [],
    });
    expect(leer(acabar(), 'valor-1')?.explicacion).toBe(
      'Lo que lee el programa después de guardarlo. De lo escrito solo queda lo que cabía en los bits.',
    );
    expect(leer(acabar({ valores: '500; 1', escalar: false }), 'valor-1')).toMatchObject({
      explicacion:
        'No cabía en el formato y se ha perdido. Todas las cuentas que lo usen se estropean con él.',
      cifras: ['Escrito: 500', 'En E4M3: `NaN`', 'Bits: 0 1111 111'],
    });
  });

  it('el balance cuenta aparte lo que se ha perdido', () => {
    expect(leer(acabar(), 'balance')).toEqual({
      nombre: 'Lo guardado frente a lo escrito',
      valor: 'hasta un 26,6 % de error',
      explicacion:
        'La media escondería a los que se han perdido. Por eso se cuentan aparte los que se han quedado en 0 y los que no han cabido.',
      cifras: ['Convertidos en 0: 2', 'Fuera del formato: 0', 'Mayor error relativo: 26,6 %'],
      relaciones: [],
    });
    expect(leer(acabar({ valores: '1; 500', escalar: false }), 'balance')).toMatchObject({
      valor: 'sin error en los que quedan',
      cifras: ['Convertidos en 0: 0', 'Fuera del formato: 1'],
    });
    expect(leer(acabar({ valores: '0,0001; 500', escalar: false }), 'balance')).toMatchObject({
      valor: 'no queda ninguno',
      cifras: ['Convertidos en 0: 1', 'Fuera del formato: 1'],
    });
    expect(motor.examinar(acabar(), 'balance')?.termino).toBe('error-relativo');
  });
});

describe('lo que se cuenta de cada valor', () => {
  const ultimos = (cambios: Partial<Configuracion>, cuantos: number): readonly string[] =>
    seguir(empezar(cambios)).textos.slice(-cuantos);

  it('con escala, si cae justo en un número o si hay que redondear', () => {
    expect(ultimos({ valores: '448; 224; 0,3' }, 4)).toEqual([
      '448 entre 1 es 448. Es un número de E4M3, y al multiplicarlo vuelve a salir 448.',
      '224 entre 1 es 224. Es un número de E4M3, y al multiplicarlo vuelve a salir 224.',
      '0,3 entre 1 es 0,3. Lo más cercano en E4M3 es 0,3125, que al volver a multiplicar da 0,3125.',
      'De los 3 valores, el que peor queda es 0,3, con un error del 4,17 %.',
    ]);
  });

  it('sin escala', () => {
    expect(ultimos({ valores: '1,5; 0,3; 0,0001; 500', escalar: false }, 5)).toEqual([
      '1,5 es un número de E4M3 y se guarda sin error.',
      '0,3 se guarda como 0,3125, que es lo más cercano en E4M3.',
      '0,0001 no llega a la mitad del menor número de E4M3 y se convierte en 0.',
      '500 pasa de 448, el mayor número de E4M3, y se guarda como `NaN`.',
      'De 4 valores, 1 se ha convertido en 0 y 1 se ha salido del formato. De los demás, el que peor queda es 0,3, con un error del 4,17 %.',
    ]);
  });

  it('en la mitad justa del menor número gana el 0, y un pelo más arriba ya no', () => {
    const estado = acabar({ valores: '1/1024; 0,000977; 1/512', escalar: false });
    expect(guardados(estado).slice(0, 3)).toEqual(['0', '0,00195312', '0,00195312']);
  });

  it('el error se compara con lo escrito también en los negativos', () => {
    const estado = acabar({ valores: '-0,3; 448' });
    expect(valor(estado, 'valor-1')).toBe('−0,3125');
    expect(cifra(estado, 'valor-1', 'Error relativo')).toBe('4,17 %');
    expect(cifra(estado, 'valor-1', 'Bits')).toBe('1 0101 010');
  });

  it('narrar algo sin piezas no las inventa', () => {
    expect(motor.narrar({ tipo: 'no-procede', texto: 'Nada.', piezas: [] })).toEqual({ texto: 'Nada.' });
  });
});

describe('los bordes de los grupos', () => {
  it.each([1, 16])('de %s en %s, sí', (deCuantos) => {
    expect(empezar({ deCuantos }).deCuantos).toBe(deCuantos);
    expect(hacer(empezar(), { tipo: 'agrupar', deCuantos }).deCuantos).toBe(deCuantos);
  });

  it.each([0, 17, 2.5])('de %s en %s no se puede', (deCuantos) => {
    expect(empezar({ deCuantos }).deCuantos).toBe(16);
  });
});

describe('los invariantes notan un estado roto', () => {
  const [ninguno, elMayor, elSigno, mediaUlp, losCeros] = motor.invariantes;
  const bueno = acabar({ valores: '448; 0,3; 0,0001' });
  const con = (lugar: number, cambios: Partial<Estado['guardados'][number]>): Estado => ({
    ...bueno,
    guardados: bueno.guardados.map((patron, cual) => (cual === lugar ? { ...patron, ...cambios } : patron)),
  });

  it('el de partida los cumple todos', () => {
    for (const { seCumple } of motor.invariantes) expect(seCumple(bueno)).toBe(true);
  });

  it('un valor que se sale aunque haya escala, y que sin ella sí puede', () => {
    expect(ninguno?.seCumple(con(1, { orden: '127' }))).toBe(false);
    expect(ninguno?.seCumple({ ...con(1, { orden: '127' }), escalar: false })).toBe(true);
  });

  it('un mayor que no se recupera entero', () => {
    expect(elMayor?.seCumple(con(0, { orden: '120' }))).toBe(false);
    expect(elMayor?.seCumple(con(1, { orden: '40' }))).toBe(true);
    expect(elMayor?.seCumple({ ...con(0, { orden: '120' }), escalar: false })).toBe(true);
  });

  it('un signo cambiado', () => {
    expect(elSigno?.seCumple(con(1, { negativo: true }))).toBe(false);
  });

  it('un error de más de media ulp en un número normal', () => {
    expect(mediaUlp?.seCumple(con(1, { orden: '60' }))).toBe(false);
    // Por debajo del menor normal no se promete nada.
    expect(mediaUlp?.seCumple(con(2, { orden: '1' }))).toBe(true);
  });

  it('un cero que no debía serlo', () => {
    expect(losCeros?.seCumple(con(1, { orden: '0' }))).toBe(false);
  });
});
