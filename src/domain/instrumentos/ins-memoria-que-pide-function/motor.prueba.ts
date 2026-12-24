import { describe, expect, it } from 'vitest';
import { escribirSentencia, juzgar } from './lambda.ts';
import type { Captura } from './lambda.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import { dondeEsta, examinar, hacenFalta, respuestaDe, yaSobra } from './piezas.ts';

const AVANZAR: Accion = { tipo: 'avanzar' };
const en = (caja: Configuracion['caja'], ...capturas: readonly Captura[]): Configuracion => ({
  capturas,
  caja,
});

function pasar(estado: Estado, ...acciones: readonly Accion[]): Estado {
  return acciones.reduce((antes, accion) => motor.reducir(antes, accion).estado, estado);
}

/** Todo lo que se cuenta hasta que no queda nada por preguntar, y cómo acaba. */
function historia(configuracion: Configuracion): {
  readonly textos: readonly string[];
  readonly final: Estado;
} {
  const textos: string[] = [];
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const { estado: nuevo, sucesos } = motor.reducir(estado, accion);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = nuevo;
  }
  return { textos, final: estado };
}

describe('lo que se cuenta', () => {
  it.each([
    [
      'dos números caben justos',
      en('function', 'largo', 'largo'),
      [
        '`std::function` se puede copiar, y por eso exige que la lambda también se pueda. Esta se puede.',
        'La lambda mide 16 bytes y el hueco, 16. Por tamaño, cabe.',
        'Se puede copiar byte a byte, sin que nadie más se entere.',
        'La lambda se queda en el hueco. No se ha pedido memoria.',
      ],
    ],
    [
      'con tres no se pregunta cómo se copian',
      en('function', 'largo', 'largo', 'largo'),
      [
        '`std::function` se puede copiar, y por eso exige que la lambda también se pueda. Esta se puede.',
        'La lambda mide 24 bytes y el hueco, 16. No cabe.',
        'Se piden 24 bytes al montón, la lambda se deja allí y en el hueco se apunta dónde.',
      ],
    ],
    [
      'un puntero compartido cabe, y ni aun así',
      en('function', 'compartido'),
      [
        '`std::function` se puede copiar, y por eso exige que la lambda también se pueda. Esta se puede.',
        'La lambda mide 16 bytes y el hueco, 16. Por tamaño, cabe.',
        'Copiar los bytes de `a` no basta, porque tiene que enterarse de que hay otra copia. `std::function` mueve lo que hay en su hueco copiando los 16 bytes, así que ahí no lo quiere.',
        'Se piden 16 bytes al montón, la lambda se deja allí y en el hueco se apunta dónde.',
      ],
    ],
    [
      'la caja que solo se mueve sí lo lleva dentro',
      en('solo-mover', 'compartido', 'entero'),
      [
        '`std::move_only_function` no se copia, y tampoco le pide a la lambda que se pueda copiar.',
        'La lambda mide 24 bytes y el hueco, 24. Por tamaño, cabe. De ellos, 4 bytes son relleno.',
        'Para llevarla dentro hay que llamar al constructor de movimiento de `a`. `std::move_only_function` tiene una función que lo hace.',
        'La lambda se queda en el hueco. No se ha pedido memoria.',
      ],
    ],
    [
      'lo que no se copia no compila',
      en('function', 'entero', 'unico'),
      [
        '`std::function` se puede copiar, y para eso tendría que copiar la lambda. Un `std::unique_ptr`, como `b`, no se deja. El programa no compila.',
      ],
    ],
    [
      'y en la otra, sí',
      en('solo-mover', 'unico', 'unico', 'largo'),
      [
        '`std::move_only_function` no se copia nunca, así que admite `a` y `b`, que tampoco se dejan copiar.',
        'La lambda mide 24 bytes y el hueco, 24. Por tamaño, cabe.',
        'Para llevarla dentro hay que llamar al constructor de movimiento de `a` y `b`. `std::move_only_function` tiene una función que lo hace.',
        'La lambda se queda en el hueco. No se ha pedido memoria.',
      ],
    ],
    [
      'la prestada no pregunta casi nada',
      en('prestada', 'texto', 'largo'),
      [
        '`std::function_ref` no se queda con la lambda. Le da igual lo que mida y si se puede copiar.',
        'En el hueco se apunta dónde está la lambda, que no se ha movido. Si desaparece, la dirección ya no vale.',
      ],
    ],
    [
      'sin capturas mide un byte',
      en('function'),
      [
        '`std::function` se puede copiar, y por eso exige que la lambda también se pueda. Esta se puede.',
        'La lambda mide 1 byte y el hueco, 16. Por tamaño, cabe.',
        'Se puede copiar byte a byte, sin que nadie más se entere.',
        'La lambda se queda en el hueco. No se ha pedido memoria.',
      ],
    ],
  ])('%s', (_, configuracion, dicho) => {
    expect(historia(configuracion).textos).toEqual(dicho);
  });

  it('la que no cabe en el hueco grande tampoco se queda en él', () => {
    expect(historia(en('solo-mover', 'texto')).textos.slice(1)).toEqual([
      'La lambda mide 32 bytes y el hueco, 24. No cabe.',
      'Se piden 32 bytes al montón, la lambda se deja allí y en el hueco se apunta dónde.',
    ]);
  });
});

describe('la sentencia', () => {
  it('guarda la lambda en la caja', () => {
    expect(escribirSentencia(['largo', 'unico'], 'function')).toEqual([
      'std::function<void()> f = [a, b = std::move(b)] { … };',
    ]);
    expect(escribirSentencia([], 'solo-mover')).toEqual(['std::move_only_function<void()> f = [] { … };']);
  });

  // Sin nombre moriría en el punto y coma, y la caja se quedaría con la dirección de algo que ya no está.
  it('si la caja no se queda con ella, antes le da un nombre', () => {
    expect(escribirSentencia(['referencia', 'largo'], 'prestada')).toEqual([
      'auto lambda = [&a, b] { … };',
      'std::function_ref<void()> f = lambda;',
    ]);
  });
});

describe('lo que toca el lector', () => {
  const medias = pasar(motor.iniciar(en('function', 'largo', 'largo')), AVANZAR, AVANZAR);
  const { final } = historia(en('function', 'largo', 'largo'));

  it('a medio preguntar, un cambio vuelve a empezar', () => {
    const { estado, sucesos } = motor.reducir(medias, { tipo: 'poner', captura: 'entero' });
    expect(estado).toEqual({
      capturas: ['largo', 'largo', 'entero'],
      caja: 'function',
      fase: 'escrita',
      peticiones: 0,
    });
    expect(sucesos[0]?.texto).toBe('La lambda captura también `c`, de tipo `int`.');
    expect(sucesos[0]?.piezas).toEqual(
      expect.arrayContaining(['lambda', 'lambda/2', 'lambda/relleno-20', 'preguntas/cabe']),
    );
  });

  it('al final, enseña dónde queda la lambda nueva', () => {
    const { estado, sucesos } = motor.reducir(final, { tipo: 'poner', captura: 'entero' });
    expect(dondeEsta(estado)).toBe('bloque');
    expect(sucesos[0]?.texto).toBe(
      'La lambda captura también `c`, de tipo `int`. Se piden 24 bytes al montón, la lambda se deja allí y en el hueco se apunta dónde.',
    );
    const vuelta = motor.reducir(estado, { tipo: 'quitar', lugar: 1 });
    expect(dondeEsta(vuelta.estado)).toBe('hueco');
    expect(vuelta.estado.capturas).toEqual(['largo', 'entero']);
    expect(vuelta.sucesos[0]?.texto).toBe(
      'Se quita `b` de los corchetes. La lambda se queda en el hueco. No se ha pedido memoria.',
    );
  });

  it('al final, lo que no compila lo dice, y en otra caja se arregla', () => {
    const { estado, sucesos } = motor.reducir(final, { tipo: 'poner', captura: 'unico' });
    expect(estado.fase).toBe('rechazada');
    expect(sucesos[0]?.texto).toContain('El programa no compila.');
    expect(examinar(estado, 'cuenta')?.valor).toBe('no compila');
    expect(examinar(estado, 'cuenta')?.explicacion).toBe('No hay programa, así que no se guarda nada.');
    const otra = motor.reducir(estado, { tipo: 'caja', caja: 'solo-mover' });
    expect(otra.estado.fase).toBe('guardada');
    expect(otra.sucesos[0]?.texto).toBe(
      'Ahora la caja es `std::move_only_function`. La lambda se queda en el hueco. No se ha pedido memoria.',
    );
  });

  it.each<[string, Estado, Accion, string]>([
    [
      'seguir cuando ya está',
      final,
      AVANZAR,
      'Ya está. Quita o pon algo entre los corchetes, o cambia de caja.',
    ],
    ['quitar donde no hay nada', final, { tipo: 'quitar', lugar: 2 }, 'Ahí no hay ninguna captura.'],
    ['cambiar a la misma caja', final, { tipo: 'caja', caja: 'function' }, 'La caja ya es `std::function`.'],
    [
      'poner lo que no cabe en la tira',
      final,
      { tipo: 'poner', captura: 'texto' },
      'Un `std::string` más ya no cabe en el dibujo. Quita algo antes.',
    ],
  ])('%s no hace nada, y lo explica', (_, estado, accion, dicho) => {
    const paso = motor.reducir(estado, accion);
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos).toEqual([{ tipo: 'no-procede', texto: dicho, piezas: [] }]);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso))).toEqual([{ texto: dicho }]);
  });

  it('cada botón dice lo que hace', () => {
    const inicio = motor.iniciar(en('function', 'largo'));
    const pasos = [inicio, pasar(inicio, AVANZAR), pasar(inicio, AVANZAR, AVANZAR)];
    expect(pasos.map((estado) => motor.describir(AVANZAR, estado))).toEqual([
      'Preguntar si la caja la acepta',
      'Medir la lambda',
      'Mirar cómo se copia',
    ]);
    expect(motor.describir(AVANZAR, pasar(inicio, AVANZAR, AVANZAR, AVANZAR))).toBe('Guardarla');
    expect(motor.describir(AVANZAR, final)).toBe('Seguir');
    expect(motor.describir({ tipo: 'poner', captura: 'compartido' }, final)).toBe(
      'Capturar un `std::shared_ptr`',
    );
    expect(motor.describir({ tipo: 'quitar', lugar: 1 }, final)).toBe('Quitar `b`');
    expect(motor.describir({ tipo: 'quitar', lugar: -1 }, final)).toBe('Quitar una captura que no está');
    expect(motor.describir({ tipo: 'caja', caja: 'prestada' }, final)).toBe(
      'Guardarla en `std::function_ref`',
    );
  });
});

describe('las preguntas', () => {
  it('solo se hacen las que hacen falta', () => {
    const preguntasDe = (configuracion: Configuracion) => hacenFalta(motor.iniciar(configuracion));
    expect(preguntasDe(en('function', 'largo'))).toEqual(['se-acepta', 'cabe', 'se-lleva']);
    expect(preguntasDe(en('function', 'texto'))).toEqual(['se-acepta', 'cabe']);
    expect(preguntasDe(en('function', 'unico'))).toEqual(['se-acepta']);
    expect(preguntasDe(en('prestada', 'largo'))).toEqual(['se-acepta']);
  });

  it('se contestan de una en una', () => {
    let estado = motor.iniciar(en('function', 'compartido'));
    const respuestas: (boolean | null)[][] = [];
    for (let paso = 0; paso < 4; paso += 1) {
      respuestas.push([
        respuestaDe(estado, 'se-acepta'),
        respuestaDe(estado, 'cabe'),
        respuestaDe(estado, 'se-lleva'),
      ]);
      estado = pasar(estado, AVANZAR);
    }
    expect(respuestas).toEqual([
      [null, null, null],
      [true, null, null],
      [true, true, null],
      [true, true, false],
    ]);
  });

  it('su ficha dice si ya se saben, y si no hacen falta', () => {
    const inicio = motor.iniciar(en('function', 'texto'));
    expect(examinar(inicio, 'preguntas/cabe')?.valor).toBe('aún no se sabe');
    expect(examinar(inicio, 'preguntas/se-lleva')?.valor).toBe('aún no se sabe');
    expect(examinar(pasar(inicio, AVANZAR), 'preguntas/se-lleva')?.valor).toBe('aún no se sabe');
    const medida = pasar(inicio, AVANZAR, AVANZAR);
    expect(examinar(medida, 'preguntas/se-lleva')?.valor).toBe('no hace falta');
    expect(yaSobra(medida, 'cabe')).toBe(false);
    const prestada = pasar(motor.iniciar(en('prestada', 'texto')), AVANZAR);
    expect(yaSobra(prestada, 'cabe') && yaSobra(prestada, 'se-lleva')).toBe(true);
    expect(examinar(medida, 'preguntas/cabe')).toMatchObject({
      nombre: '¿Cabe en el hueco?',
      valor: 'no',
      explicacion: 'La lambda mide 32 bytes y el hueco, 16. No cabe.',
    });
    expect(examinar(medida, 'preguntas/se-acepta')?.valor).toBe('sí');
    expect(examinar(medida, 'preguntas')?.valor).toBe('2 contestadas');
  });
});

describe('las piezas', () => {
  const guardada = (configuracion: Configuracion): Estado => historia(configuracion).final;

  it('la lambda está donde la han dejado', () => {
    const casos = [
      en('function', 'entero'),
      en('function', 'texto'),
      en('prestada', 'entero'),
      en('function', 'unico'),
    ].map(guardada);
    expect(casos.map((estado) => examinar(estado, 'lambda')?.padre)).toEqual([
      'caja/hueco',
      'bloque',
      null,
      null,
    ]);
    expect(casos.map(({ peticiones }) => peticiones)).toEqual([0, 1, 0, 0]);
    expect(casos.map((estado) => examinar(estado, 'caja/hueco')?.valor)).toEqual([
      'la lambda entera',
      'la dirección del bloque',
      'la dirección de la lambda',
      'vacío',
    ]);
    expect(
      casos.map((estado) => examinar(estado, 'caja/hueco')?.relaciones.map(({ hacia }) => hacia)),
    ).toEqual([[], ['bloque'], ['lambda'], []]);
  });

  it('cada dato dice de qué byte a qué byte va', () => {
    const estado = motor.iniciar(en('function', 'entero', 'largo', 'entero'));
    expect(examinar(estado, 'lambda')).toMatchObject({
      valor: '`[a, b, c] { … }`, 24 bytes',
      partes: ['lambda/0', 'lambda/1', 'lambda/2', 'lambda/relleno-4', 'lambda/relleno-20'],
    });
    expect(['0', '1', '2'].map((lugar) => examinar(estado, `lambda/${lugar}`)?.valor)).toEqual([
      'int, bytes 0 a 3',
      'long, bytes 8 a 15',
      'int, bytes 16 a 19',
    ]);
    expect(examinar(estado, 'lambda/relleno-4')?.valor).toBe('4 bytes');
    expect(examinar(estado, 'lambda/0')?.explicacion).toBe(
      'Una copia de un entero de 4 bytes. Se copia copiando sus bytes.',
    );
    expect(examinar(estado, 'lambda/3')).toBeNull();
    expect(examinar(estado, 'lambda/relleno-5')).toBeNull();
    expect(examinar(estado, 'otra-cosa')).toBeNull();
    expect(examinar(estado, 'bloque')).toBeNull();
  });

  it('el relleno dice detrás de qué está, y al quitar algo no se confunde con otro', () => {
    const antes = motor.iniciar(en('function', 'entero', 'largo', 'entero'));
    expect(['4', '20'].map((desde) => examinar(antes, `lambda/relleno-${desde}`)?.nombre)).toEqual([
      'Relleno detrás de `a`',
      'Relleno detrás de `c`',
    ]);
    const despues = pasar(antes, { tipo: 'quitar', lugar: 0 });
    expect(examinar(despues, 'lambda/relleno-12')?.nombre).toBe('Relleno detrás de `b`');
    expect(examinar(motor.iniciar(en('function')), 'lambda/relleno-0')).toMatchObject({
      nombre: 'Un byte de nadie',
      explicacion: 'El byte que ocupa un objeto vacío.',
    });
  });

  it('la caja prestada no tiene quien cuide la lambda, porque no es suya', () => {
    const prestada = motor.iniciar(en('prestada', 'largo'));
    expect(examinar(prestada, 'caja/gestor')).toBeNull();
    expect(examinar(prestada, 'caja')).toMatchObject({
      valor: '16 bytes',
      partes: ['caja/hueco', 'caja/llamar'],
    });
    const propia = motor.iniciar(en('solo-mover', 'largo'));
    expect(examinar(propia, 'caja')).toMatchObject({
      valor: '40 bytes',
      partes: ['caja/hueco', 'caja/gestor', 'caja/llamar'],
    });
    expect(examinar(propia, 'caja/gestor')?.explicacion).toMatch(/^Mueve y destruye/u);
    expect(examinar(motor.iniciar(en('function')), 'caja/gestor')?.explicacion).toMatch(/^Copia y destruye/u);
  });

  it('lo que se cuenta del hueco, del bloque y de quien llama depende de la caja', () => {
    const que = (id: string, configuracion: Configuracion) =>
      examinar(guardada(configuracion), id)?.explicacion;
    expect(que('caja/hueco', en('function', 'compartido'))).toBe(
      'El sitio que la caja reserva dentro de ella. Guarda la lambda si cabe y se puede mudar ahí, y si no, su dirección.',
    );
    // Al mover una `std::move_only_function` solo cambia de sitio la dirección del bloque.
    expect(que('bloque', en('function', 'texto'))).toBe(
      'Memoria pedida con `new`. Se devuelve cuando se destruye la caja, y al copiar la caja se pide otro.',
    );
    expect(que('bloque', en('solo-mover', 'texto'))).toBe(
      'Memoria pedida con `new`. Se devuelve cuando se destruye la caja. Si la caja se mueve a otra, el bloque se queda donde está y pasa a ser de la otra.',
    );
    // Solo la prestada no tiene más que una función.
    expect(que('caja/llamar', en('prestada', 'largo'))).toBe(
      'Sabe qué hay en el hueco y lo llama. Es lo único que recuerda qué lambda era.',
    );
    expect(que('caja/llamar', en('function', 'largo'))).toBe(
      'Sabe qué hay en el hueco y lo llama. Esta y la que la cuida son las que recuerdan qué lambda era.',
    );
    expect(que('caja/llamar', en('solo-mover', 'largo'))).toBe(que('caja/llamar', en('function', 'largo')));
  });

  it('empieza con lo que cabe en el dibujo', () => {
    expect(motor.iniciar(en('function', 'texto', 'entero', 'largo')).capturas).toEqual(['texto', 'entero']);
    expect(motor.iniciar(en('function', ...Array<Captura>(8).fill('entero'))).capturas).toHaveLength(5);
    expect(juzgar(['texto', 'largo'], 'function').destino).toBe('en-el-monton');
  });
});
