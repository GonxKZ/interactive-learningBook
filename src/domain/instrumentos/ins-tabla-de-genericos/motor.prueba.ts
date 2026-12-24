import { describe, expect, it } from 'vitest';
import { LENGUAJES, funcionesPara, llevaElTipo, nombrar } from './lenguajes.ts';
import type { Pareja, Tipo } from './lenguajes.ts';
import { motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';
import { examinar, haLlegadoA, todasLasPiezas } from './piezas.ts';

const AVANZAR: Accion = { tipo: 'avanzar' };
const COLAR: Accion = { tipo: 'colar' };
const NUMERO_Y_TEXTO: Pareja = ['entero', 'texto'];
const DOS_CLASES: Pareja = ['texto', 'persona'];

function pasar(estado: Estado, ...acciones: readonly Accion[]): Estado {
  return acciones.reduce((antes, accion) => motor.reducir(antes, accion).estado, estado);
}

function historia(pareja: Pareja, intruso = false) {
  const textos: string[] = [];
  let estado = motor.iniciar({ pareja, intruso });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { textos, final: estado };
}

describe('lo que se cuenta', () => {
  it('con un número y un texto', () => {
    expect(historia(NUMERO_Y_TEXTO).textos).toEqual([
      'Antes de usar la pila, Rust, C#, Java y TypeScript comprueban todo lo que hay dentro. C++ deja para luego lo que depende del tipo, y C y Python no miran los tipos.',
      'C, C++, Rust y C# hacen dos funciones `meter`, una para cada tipo. Java, TypeScript y Python, una para las dos pilas. En C#, la de `string` vale para cualquier clase.',
      'Con el programa en marcha, las pilas de C, C++ y Rust solo tienen sus datos, y el tipo está en el código que las usa. Las de C# saben de qué son. Las de Python llevan una nota que nadie lee, y las de Java y TypeScript, nada.',
    ]);
  });

  it('con dos clases, C# se apaña con una función', () => {
    expect(historia(DOS_CLASES).textos[1]).toBe(
      'C, C++ y Rust hacen dos funciones `meter`, una para cada tipo. C#, Java, TypeScript y Python, una para las dos pilas. En C#, los dos tipos son clases y la misma función sirve para las dos pilas.',
    );
  });

  it('con dos números, de C# no hay nada que añadir', () => {
    expect(historia(['entero', 'decimal']).textos[1]).toBe(
      'C, C++, Rust y C# hacen dos funciones `meter`, una para cada tipo. Java, TypeScript y Python, una para las dos pilas.',
    );
  });

  it('con el mismo tipo dos veces, todos hacen una', () => {
    expect(historia(['decimal', 'decimal']).textos[1]).toBe(
      'Las dos pilas son del mismo tipo, y a los siete les basta con una función.',
    );
  });

  it('con un texto que se cuela', () => {
    expect(historia(NUMERO_Y_TEXTO, true).textos.slice(3)).toEqual([
      'Se escribe una línea que mete el texto «nueve» en la pila de números. En C, C++, Rust, C# y Java no compila. TypeScript se queja, y el JavaScript que ha escrito lo mete igual. Python no dice nada.',
      'Se saca el último y se le suma 1. JavaScript pega el 1 al texto y escribe «nueve1». Python se para con un `TypeError`, en la suma y no donde se metió el texto.',
    ]);
  });
});

describe('cuántas funciones hace cada uno', () => {
  const cuentas = (pareja: Pareja) => LENGUAJES.map((lenguaje) => funcionesPara(lenguaje, pareja));

  it('según lo que sean los dos tipos', () => {
    expect(cuentas(NUMERO_Y_TEXTO)).toEqual([2, 2, 2, 2, 1, 1, 1]);
    expect(cuentas(['persona', 'decimal'])).toEqual([2, 2, 2, 2, 1, 1, 1]);
    expect(cuentas(['entero', 'decimal'])).toEqual([2, 2, 2, 2, 1, 1, 1]);
    expect(cuentas(DOS_CLASES)).toEqual([2, 2, 2, 1, 1, 1, 1]);
    expect(cuentas(['texto', 'texto'])).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  it('y si llevan escrito para quién son', () => {
    const conTipo = (tipo: Tipo) => LENGUAJES.filter((lenguaje) => llevaElTipo(lenguaje, tipo));
    expect(conTipo('entero')).toEqual(['c', 'cpp', 'rust', 'csharp']);
    expect(conTipo('decimal')).toEqual(conTipo('entero'));
    // En C#, la de una clase es la de todas.
    expect(conTipo('texto')).toEqual(['c', 'cpp', 'rust']);
    expect(conTipo('persona')).toEqual(conTipo('texto'));
  });

  it('los nombres se juntan como se dicen', () => {
    expect([nombrar([]), nombrar(['c']), nombrar(['c', 'cpp']), nombrar(['c', 'cpp', 'rust'])]).toEqual([
      '',
      'C',
      'C y C++',
      'C, C++ y Rust',
    ]);
  });
});

describe('colar un texto', () => {
  const enMarcha = historia(NUMERO_Y_TEXTO).final;

  it('se puede probar cuando ya está todo en marcha', () => {
    const { estado, sucesos } = motor.reducir(enMarcha, COLAR);
    expect(estado).toEqual({ pareja: NUMERO_Y_TEXTO, intruso: true, fase: 'colado' });
    expect(sucesos[0]?.tipo).toBe('colado');
    expect(sucesos[0]?.piezas).toEqual(
      expect.arrayContaining(['c/intruso', 'java', 'python/pilas', 'python/intruso']),
    );
    expect(motor.siguiente(estado)).toEqual(AVANZAR);
  });

  it.each<[string, Estado, string]>([
    [
      'antes de tiempo',
      motor.iniciar({ pareja: NUMERO_Y_TEXTO, intruso: false }),
      'Todavía no hay ninguna pila en marcha.',
    ],
    ['dos veces', pasar(enMarcha, COLAR), 'Ya se ha intentado.'],
    [
      'en una pila de textos',
      historia(DOS_CLASES).final,
      'La primera pila tiene que ser de números para que un texto sobre en ella.',
    ],
  ])('%s no hace nada, y lo explica', (_, estado, dicho) => {
    const paso = motor.reducir(estado, COLAR);
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso))).toEqual([{ texto: dicho }]);
  });

  it('sin números, no llega a pedirse', () => {
    expect(motor.iniciar({ pareja: DOS_CLASES, intruso: true }).intruso).toBe(false);
  });

  it('al acabar, ya no queda nada que hacer', () => {
    const { estado, sucesos } = motor.reducir(enMarcha, AVANZAR);
    expect(estado).toBe(enMarcha);
    expect(sucesos[0]?.texto).toBe('Ya está todo en marcha.');
  });
});

describe('las piezas', () => {
  const colado = pasar(historia(NUMERO_Y_TEXTO).final, COLAR);

  it('aparecen según se llega a ellas', () => {
    const inicio = motor.iniciar({ pareja: NUMERO_Y_TEXTO, intruso: true });
    const deJava = (estado: Estado) => todasLasPiezas(estado).filter((id) => id.startsWith('java/'));
    expect(deJava(inicio)).toEqual(['java/fuente']);
    expect(deJava(pasar(inicio, AVANZAR, AVANZAR))).toEqual(['java/fuente', 'java/codigo']);
    expect(deJava(pasar(inicio, AVANZAR, AVANZAR, AVANZAR))).toEqual([
      'java/fuente',
      'java/codigo',
      'java/pilas',
    ]);
    expect(deJava(colado)).toEqual(['java/fuente', 'java/codigo', 'java/pilas', 'java/intruso']);
    expect(['java/codigo', 'java/pilas', 'java/intruso'].map((id) => examinar(inicio, id))).toEqual([
      null,
      null,
      null,
    ]);
    expect(examinar(inicio, 'go')).toBeNull();
    expect(examinar(colado, 'java/otra')).toBeNull();
    expect(haLlegadoA(colado, 'usado')).toBe(false);
  });

  it('el texto está dentro de la pila donde ha entrado, y si no, fuera', () => {
    const donde = LENGUAJES.map((lenguaje) => examinar(colado, `${lenguaje}/intruso`));
    expect(donde.map((pieza) => pieza?.padre)).toEqual([
      'c',
      'cpp',
      'rust',
      'csharp',
      'java',
      'typescript/pilas',
      'python/pilas',
    ]);
    const usado = pasar(colado, AVANZAR);
    expect(examinar(usado, 'typescript/intruso')?.valor).toBe('al sumarle 1, `nueve1`');
    expect(examinar(usado, 'python/intruso')?.valor).toBe('al sumarle 1, `TypeError`');
    expect(examinar(usado, 'c/intruso')?.valor).toBe('no compila');
    expect(examinar(usado, 'python/pilas')?.valor).toBe('los datos y una nota, y un texto en la primera');
    // Cada dato sí sabe su clase, y por eso Java se para al sacarlo.
    expect(examinar(usado, 'java/pilas')?.explicacion).toBe(
      'Las dos pilas son de la misma clase, `Pila`. Mirándolas ya no se puede saber de qué era cada una.',
    );
  });

  it('dicen lo que se sabe de cada lenguaje', () => {
    expect(examinar(colado, 'typescript')).toMatchObject({
      nombre: 'TypeScript',
      valor: 'pilas de `number` y `string`',
      partes: ['typescript/fuente', 'typescript/codigo', 'typescript/pilas'],
    });
    expect(examinar(colado, 'csharp')?.explicacion).toContain('artículo de 2001');
    expect(examinar(colado, 'cpp/fuente')?.valor).toBe('pilas de `int` y `string`, comprobado a medias');
    expect(examinar(colado, 'c/fuente')?.explicacion).toMatch(/^La macro es un texto/u);
    expect(examinar(colado, 'python/fuente')?.explicacion).toMatch(/^Al leer la clase/u);
    expect(examinar(motor.iniciar({ pareja: DOS_CLASES, intruso: false }), 'c/fuente')).toMatchObject({
      valor: 'pilas de `char*` y `Persona`',
      explicacion: 'Una sola pila en el programa, que se usa con dos tipos.',
    });
  });

  it('el código se explica según a quién sirva', () => {
    const conClases = historia(DOS_CLASES).final;
    const explicar = (estado: Estado, lenguaje: string) =>
      examinar(estado, `${lenguaje}/codigo`)?.explicacion;
    expect(explicar(colado, 'rust')).toBe(
      'Cada tipo tiene su función, con el tamaño y las instrucciones que le van. El compilador la escribe la primera vez que se usa.',
    );
    expect(explicar(colado, 'cpp')).toBe(explicar(colado, 'rust'));
    expect(explicar(colado, 'c')).toBe(
      'Cada tipo tiene su función, con el tamaño y las instrucciones que le van. El preprocesador la deja escrita donde se pone la macro, aunque luego no la llame nadie.',
    );
    expect(explicar(colado, 'csharp')).toBe(
      'La máquina virtual hace una función para `int`, que se guarda entero. La de `string` vale para cualquier clase, porque de todas se guarda una dirección.',
    );
    expect(explicar(historia(['persona', 'decimal']).final, 'csharp')).toBe(
      'La máquina virtual hace una función para `double`, que se guarda entero. La de `Persona` vale para cualquier clase, porque de todas se guarda una dirección.',
    );
    expect(explicar(historia(['entero', 'decimal']).final, 'csharp')).toMatch(
      /^La máquina virtual hace una función para cada tipo/u,
    );
    expect(explicar(conClases, 'csharp')).toMatch(/^De una clase, la pila guarda siempre una dirección/u);
    expect(explicar(colado, 'java')).toContain('`Object`');
    expect(explicar(colado, 'typescript')).toMatch(/^Es JavaScript/u);
    expect(explicar(colado, 'python')).toContain('La `T` sigue escrita');
    expect(examinar(colado, 'c/codigo')).toMatchObject({
      valor: 'dos funciones',
      relaciones: [{ hacia: 'c/pilas' }],
    });
    const antes = pasar(motor.iniciar({ pareja: DOS_CLASES, intruso: false }), AVANZAR, AVANZAR);
    expect(examinar(antes, 'csharp/codigo')).toMatchObject({ valor: 'una función', relaciones: [] });
  });

  it('cada botón dice lo que hace', () => {
    let estado = motor.iniciar({ pareja: NUMERO_Y_TEXTO, intruso: true });
    const botones: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      botones.push(motor.describir(AVANZAR, estado));
      estado = pasar(estado, AVANZAR);
    }
    expect(botones).toEqual([
      'Comprobar la pila',
      'Convertirla en código',
      'Ponerla en marcha',
      'Meter un texto entre los números',
      'Sumarle 1 al último',
      'Seguir',
    ]);
    expect(motor.describir(COLAR, estado)).toBe('Meter un texto entre los números');
  });
});
