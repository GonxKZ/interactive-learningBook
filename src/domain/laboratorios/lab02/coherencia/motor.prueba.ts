import { describe, expect, it } from 'vitest';
import { invariantes } from './invariantes.ts';
import { defectosDe, motorDeCoherencia } from './motor.ts';
import { PROTOCOLOS } from './tabla.ts';
import type { Protocolo } from './tabla.ts';
import type { Accion, Configuracion, Estado, Operacion, Variable } from './tipos.ts';

const leer = (variable = 0): Operacion => ({ tipo: 'leer', variable });
const escribir = (valor: number, variable = 0): Operacion => ({ tipo: 'escribir', variable, valor });
const sumar = (variable = 0): Operacion => ({ tipo: 'sumar', variable });
const echar = (variable = 0): Operacion => ({ tipo: 'echar', variable });

const A: Variable = { nombre: 'a', byte: 0 };
const B: Variable = { nombre: 'b', byte: 8 };
const LEJOS: Variable = { nombre: 'c', byte: 64 };

const configurar = (
  protocolo: Protocolo,
  nucleos = 2,
  variables: readonly Variable[] = [A, B],
  ritmo: Configuracion['ritmo'] = 'operacion',
): Configuracion => ({
  protocolo,
  variables,
  programas: Array.from({ length: nucleos }, () => []),
  turnos: [],
  ritmo,
});

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motorDeCoherencia.reducir(actual, accion).estado, estado);

const pedir = (nucleo: number, operacion: Operacion): Accion => ({ tipo: 'pedir', nucleo, operacion });

/** Empieza de cero y hace estas operaciones, cada una entera. */
const tras = (configuracion: Configuracion, ...pedidos: readonly (readonly [number, Operacion])[]): Estado =>
  hacer(
    motorDeCoherencia.iniciar(configuracion),
    ...pedidos.map(([nucleo, operacion]) => pedir(nucleo, operacion)),
  );

const letras = ({ sistema }: Estado, linea = 0): string =>
  sistema.copias.map((suyas) => suyas[linea]?.estado).join('');

const narrado = (estado: Estado, accion: Accion): string =>
  motorDeCoherencia
    .reducir(estado, accion)
    .sucesos.map((suceso) => motorDeCoherencia.narrar(suceso).texto)
    .join(' ');

/** Una operación mensaje a mensaje: lo que se cuenta en cada paso. */
function mensajeAMensaje(estado: Estado, nucleo: number, operacion: Operacion): readonly string[] {
  const lento: Estado = { ...estado, configuracion: { ...estado.configuracion, ritmo: 'mensaje' } };
  const primera = pedir(nucleo, operacion);
  const textos = [narrado(lento, primera)];
  let actual = hacer(lento, primera);
  while (actual.sistema.enCurso !== null) {
    textos.push(narrado(actual, { tipo: 'entregar' }));
    actual = hacer(actual, { tipo: 'entregar' });
  }
  return textos;
}

const ENTRE_DOS = [
  [0, leer()],
  [1, leer()],
  [0, escribir(5)],
  [1, leer()],
  [1, sumar()],
] as const;

describe('en qué queda la línea', () => {
  const paso = (protocolo: Protocolo): readonly string[] =>
    ENTRE_DOS.map((_, hasta) => letras(tras(configurar(protocolo), ...ENTRE_DOS.slice(0, hasta + 1))));

  it('MSI: leer la deja en S; escribir, en M y sin más copias', () => {
    expect(paso('msi')).toEqual(['SI', 'SS', 'MI', 'SS', 'IM']);
  });
  it('MESI: quien lee una línea que no tiene nadie se la queda en E', () => {
    expect(paso('mesi')).toEqual(['EI', 'SS', 'MI', 'SS', 'IM']);
  });
  it('MOESI: quien ha escrito comparte su copia y sigue respondiendo de ella', () => {
    expect(paso('moesi')).toEqual(['EI', 'SS', 'MI', 'OS', 'IM']);
  });
  it('con directorio, lo mismo que MESI', () => {
    expect(paso('directorio')).toEqual(paso('mesi'));
  });

  it.each(PROTOCOLOS)('%s: el valor pasa de un núcleo a otro', (protocolo) => {
    const { sistema, leido } = tras(configurar(protocolo), ...ENTRE_DOS);
    expect(sistema.vigente.map(({ valor }) => valor)).toEqual([6, 0]);
    expect(leido.map((lectura) => lectura?.dato.valor)).toEqual([0, 5]);
  });
});

describe('las cuentas de una historia hecha a mano', () => {
  // 0 lee, 1 lee, 0 escribe, 1 lee, 1 suma.
  const cuentas = (protocolo: Protocolo) => tras(configurar(protocolo), ...ENTRE_DOS).sistema.cuentas;

  it('por el bus son cinco peticiones y cada una hace mirar al otro núcleo', () => {
    expect(cuentas('msi')).toEqual({
      peticiones: 5,
      // Cinco peticiones y cinco veces la línea.
      mensajes: 10,
      busquedas: 5,
      // El 0 contesta a la segunda lectura del 1. Las demás las contesta la memoria, también a quien ya la tiene.
      entreCaches: 1,
      deLaMemoria: 4,
      aLaMemoria: 1,
      invalidadas: 2,
      calladas: 0,
      verdaderas: 1,
      falsas: 0,
    });
  });

  it('con MESI, la primera lectura ajena la contesta quien la tiene en E', () => {
    expect(cuentas('mesi')).toMatchObject({ entreCaches: 2, deLaMemoria: 3, aLaMemoria: 2 });
  });

  it('con MOESI, la memoria no recibe lo que ha escrito el 0', () => {
    expect(cuentas('moesi')).toMatchObject({ entreCaches: 3, deLaMemoria: 2, aLaMemoria: 1 });
  });

  it('con directorio hacen falta más mensajes', () => {
    // GetS y línea; GetS, reenvío y línea a los dos sitios; GetM, línea, aviso y acuse; otra vez cuatro; otra vez cuatro.
    expect(cuentas('directorio')).toMatchObject({ peticiones: 5, mensajes: 18, busquedas: 4, aLaMemoria: 2 });
  });
});

describe('por qué se vuelve a pedir una línea', () => {
  it('si no le da la E a quien la tiene solo, dice por qué', () => {
    const pasos = [
      [0, 'leer'],
      [1, 'leer'],
      [0, 'echar'],
      [1, 'echar'],
      [0, 'leer'],
    ] as const;
    const contar = (protocolo: Configuracion['protocolo']): string => {
      let estado = motorDeCoherencia.iniciar({
        protocolo,
        variables: [{ nombre: 'a', byte: 0 }],
        programas: [[], []],
        turnos: [],
        ritmo: 'mensaje',
      });
      let texto = '';
      for (const [nucleo, tipo] of pasos) {
        texto = '';
        let accion: Accion | null = { tipo: 'pedir', nucleo, operacion: { tipo, variable: 0 } };
        while (accion !== null) {
          const paso = motorDeCoherencia.reducir(estado, accion);
          estado = paso.estado;
          texto += paso.sucesos.map((suceso) => motorDeCoherencia.narrar(suceso).texto).join(' ');
          accion = estado.sistema.enCurso === null ? null : { tipo: 'entregar' };
        }
      }
      return texto;
    };
    const PORQUE =
      'nadie le dice cuándo se echa una copia en S, así que no puede asegurar que esta sea la única.';
    expect(contar('mesi')).toContain(PORQUE);
    // Sin el estado E no hay nada que explicar, y con directorio la memoria se entera.
    expect(contar('msi')).not.toContain(PORQUE);
    expect(contar('directorio')).toContain('no la tiene nadie');
  });

  it('es compartición falsa si nadie ha tocado lo que se busca, y verdadera si ha cambiado', () => {
    const falsa = tras(configurar('mesi'), [0, sumar(0)], [1, sumar(1)], [0, sumar(0)]);
    expect(falsa.sistema.cuentas).toMatchObject({ falsas: 1, verdaderas: 0 });
    const verdadera = tras(configurar('mesi'), [0, sumar(0)], [1, sumar(0)], [0, sumar(0)]);
    expect(verdadera.sistema.cuentas).toMatchObject({ falsas: 0, verdaderas: 1 });
  });

  it('escribir lo mismo que había también cuenta como un cambio', () => {
    const estado = tras(configurar('mesi'), [0, escribir(0)], [1, escribir(0)], [0, leer()]);
    expect(estado.sistema.cuentas).toMatchObject({ falsas: 0, verdaderas: 1 });
  });

  it('no es ninguna de las dos si no quedaba ni la copia caducada', () => {
    const estado = tras(configurar('mesi'), [0, sumar(0)], [0, echar()], [1, sumar(1)], [0, sumar(0)]);
    expect(estado.sistema.cuentas).toMatchObject({ falsas: 0, verdaderas: 0 });
  });
});

describe('echar una línea', () => {
  it.each([
    ['msi', 'nadie'],
    ['mesi', 'nadie'],
    ['directorio', 'nadie'],
    ['moesi', 'nadie'],
  ] as const)('%s: si estaba en M, la memoria recibe lo escrito', (protocolo, apunte) => {
    const { sistema } = tras(configurar(protocolo), [0, escribir(9)], [0, echar()]);
    expect(sistema.memoria[0]).toMatchObject({ apunte, dueno: null, lectores: [] });
    expect(sistema.memoria[0]?.datos[0]?.valor).toBe(9);
    expect(sistema.copias[0]?.[0]).toEqual({ estado: 'I', datos: null });
    expect(sistema.cuentas.aLaMemoria).toBe(1);
  });

  it('en O, la memoria se pone al día y cuenta con que queden copias en S', () => {
    const estado = tras(configurar('moesi'), [0, escribir(9)], [1, leer()], [0, echar()]);
    expect(letras(estado)).toBe('IS');
    expect(estado.sistema.memoria[0]).toMatchObject({ apunte: 'repartida' });
    expect(letras(hacer(estado, pedir(0, leer())))).toBe('SS');
  });

  it('en E avisa sin mandar la línea, y el siguiente que la lea se la queda en E', () => {
    const estado = tras(configurar('mesi'), [0, leer()], [0, echar()]);
    expect(estado.sistema.cuentas).toMatchObject({ mensajes: 3, aLaMemoria: 0 });
    expect(letras(hacer(estado, pedir(1, leer())))).toBe('IE');
  });

  it('en S no avisa por el bus, y la memoria sigue creyendo que alguien la tiene', () => {
    const estado = tras(configurar('mesi'), [0, leer()], [1, leer()], [0, echar()], [1, echar()]);
    expect(letras(estado)).toBe('II');
    expect(letras(hacer(estado, pedir(0, leer())))).toBe('SI');
  });

  it('en S sí avisa al directorio, que borra al que se va y se entera cuando no queda nadie', () => {
    const uno = tras(configurar('directorio'), [0, leer()], [1, leer()], [0, echar()]);
    expect(uno.sistema.memoria[0]).toMatchObject({ apunte: 'repartida', lectores: [1] });
    const ninguno = hacer(uno, pedir(1, echar()));
    expect(ninguno.sistema.memoria[0]).toMatchObject({ apunte: 'nadie', lectores: [] });
    expect(letras(hacer(ninguno, pedir(0, leer())))).toBe('EI');
  });

  it('no hay nada que hacer si no se tiene', () => {
    const inicio = motorDeCoherencia.iniciar(configurar('mesi'));
    expect(narrado(inicio, pedir(0, echar()))).toBe(
      'El núcleo 0 no tiene ninguna copia de la línea 0 que valga, así que no hay nada que echar.',
    );
  });
});

describe('mensaje a mensaje', () => {
  it('por el bus, escribir en una línea compartida quita las demás copias y la memoria contesta', () => {
    const estado = tras(configurar('mesi', 4), [0, leer()], [1, leer()], [2, leer()]);
    expect(mensajeAMensaje(estado, 0, escribir(1))).toEqual([
      'El núcleo 0 quiere escribir 1 en `a`. Tiene la línea 0 en S, que deja leer y no escribir. Pide GetM por el bus.',
      'Todos oyen que el núcleo 0 quiere la línea 0 para escribir. Los núcleos 1 y 2 pierden su copia, que estaba en S. Contesta la memoria, que manda la línea aunque el 0 ya la tenga.',
      'El núcleo 0 ya puede escribir: su copia de la línea 0 pasa a M. Escribe 1 en `a`.',
    ]);
  });

  it('quien la tiene en O no espera a que le manden nada', () => {
    const estado = tras(configurar('moesi'), [0, escribir(1)], [1, leer()]);
    expect(mensajeAMensaje(estado, 0, sumar())).toEqual([
      'El núcleo 0 quiere sumar 1 a `a`. Tiene la línea 0 en O, que deja leer y no escribir. Pide GetM por el bus.',
      'Todos oyen que el núcleo 0 quiere la línea 0 para escribir. El núcleo 1 pierde su copia, que estaba en S. El núcleo 0 ya puede escribir: su copia de la línea 0 pasa a M. Suma 1 a `a`, que pasa a valer 2.',
    ]);
  });

  it('con directorio se avisa solo a quien la tiene, y hay que esperar sus acuses', () => {
    const estado = tras(configurar('directorio', 4), [0, leer()], [1, leer()], [3, leer()]);
    expect(mensajeAMensaje(estado, 0, escribir(1))).toEqual([
      'El núcleo 0 quiere escribir 1 en `a`. Tiene la línea 0 en S, que deja leer y no escribir. Pide GetM al directorio.',
      'El directorio mira lo que tiene apuntado de la línea 0: la tienen para leer los núcleos 0, 1 y 3. Se la manda al 0, le dice que espere 2 acuses y avisa a los núcleos 1 y 3 para que tiren la suya.',
      'Los núcleos 1 y 3 tiran su copia, que estaba en S, y se lo dicen al 0. Al núcleo 0 le llega la línea 0, pero todavía no puede escribir en ella: le faltan 2 acuses.',
      'Llegan los 2 acuses. El núcleo 0 ya puede escribir: su copia de la línea 0 pasa a M. Escribe 1 en `a`.',
    ]);
  });

  it('con directorio, una línea modificada tarda un mensaje más', () => {
    const estado = tras(configurar('directorio', 3), [0, escribir(3)]);
    expect(mensajeAMensaje(estado, 2, sumar())).toEqual([
      'El núcleo 2 quiere sumar 1 a `a`. No tiene la línea 0. Pide GetM al directorio.',
      'El directorio mira lo que tiene apuntado de la línea 0: responde de ella el núcleo 0. Le reenvía la petición para que se la mande al 2 y se quede sin ella, y apunta que ahora responde el 2.',
      'El núcleo 0 la tenía en M: la manda al núcleo 2 y se queda sin ella.',
      'Al núcleo 2 le llega la línea 0, y la guarda en M. Suma 1 a `a`, que pasa a valer 4.',
    ]);
  });

  it('echar una línea modificada la devuelve a la memoria', () => {
    expect(mensajeAMensaje(tras(configurar('mesi'), [0, escribir(3)]), 0, echar())).toEqual([
      'El núcleo 0 necesita el sitio de la línea 0. La tenía en M, así que manda la línea a la memoria con un PutM.',
      'La memoria la guarda y vuelve a estar al día. Apunta que la línea 0 ya no la tiene nadie. El núcleo 0 ya puede usar ese sitio para otra línea.',
    ]);
    expect(mensajeAMensaje(tras(configurar('directorio'), [0, leer()], [1, leer()]), 0, echar())).toEqual([
      'El núcleo 0 necesita el sitio de la línea 0. La tenía en S, así que avisa de que ya no la tiene con un PutS.',
      'El directorio borra al núcleo 0 de su lista. En ella queda el núcleo 1.',
      'El núcleo 0 ya puede usar ese sitio para otra línea.',
    ]);
  });
});

describe('los turnos', () => {
  const PROGRAMAS: Configuracion = {
    protocolo: 'mesi',
    variables: [A, LEJOS],
    programas: [[sumar(0), leer(1)], [sumar(1)]],
    turnos: [0, 1, 0],
    ritmo: 'mensaje',
  };

  it('sigue el primero de la lista, y el lector puede elegir a cualquiera al que le quede algo', () => {
    const inicio = motorDeCoherencia.iniciar(PROGRAMAS);
    expect(motorDeCoherencia.siguiente(inicio)).toEqual({ tipo: 'empezar', nucleo: 0 });
    expect(motorDeCoherencia.alternativas?.(inicio)).toEqual([
      { tipo: 'empezar', nucleo: 0 },
      { tipo: 'empezar', nucleo: 1 },
    ]);
    const conElUno = hacer(inicio, { tipo: 'empezar', nucleo: 1 });
    expect(conElUno.turnos).toEqual([0, 0]);
    expect(conElUno.empezadas).toEqual([0, 1]);
  });

  it('con una petición en marcha solo se puede dejar que llegue el mensaje', () => {
    const ocupado = hacer(motorDeCoherencia.iniciar(PROGRAMAS), { tipo: 'empezar', nucleo: 0 });
    expect(motorDeCoherencia.alternativas?.(ocupado)).toEqual([{ tipo: 'entregar' }]);
    for (const accion of [{ tipo: 'empezar', nucleo: 1 }, pedir(1, leer())] as const) {
      expect(motorDeCoherencia.reducir(ocupado, accion).estado).toBe(ocupado);
      expect(narrado(ocupado, accion)).toBe(
        'Hay una petición en marcha. Deja que acabe antes de empezar otra.',
      );
    }
  });

  it('acaba cuando no queda nada en ningún programa', () => {
    let estado = motorDeCoherencia.iniciar(PROGRAMAS);
    let pasos = 0;
    for (
      let sigue = motorDeCoherencia.siguiente(estado);
      sigue !== null;
      sigue = motorDeCoherencia.siguiente(estado)
    ) {
      estado = hacer(estado, sigue);
      pasos += 1;
    }
    // Tres por cada una de las dos sumas, y tres para leer la línea que el 1 tiene en M.
    expect(pasos).toBe(9);
    expect(estado.leido[0]).toEqual({ nucleo: 0, variable: 1, dato: { valor: 1, version: 1 } });
    expect(narrado(estado, { tipo: 'empezar', nucleo: 0 })).toBe('Ese núcleo no tiene nada más que hacer.');
  });

  it('se dice antes lo que va a pasar', () => {
    const inicio = motorDeCoherencia.iniciar(PROGRAMAS);
    expect(motorDeCoherencia.describir({ tipo: 'empezar', nucleo: 1 }, inicio)).toBe(
      'El núcleo 1 suma 1 a `c`',
    );
    expect(motorDeCoherencia.describir({ tipo: 'entregar' }, inicio)).toBe('No hay ningún mensaje de camino');
    expect(motorDeCoherencia.describir(pedir(1, escribir(4)), inicio)).toBe('El núcleo 1 escribe 4 en `a`');
    expect(motorDeCoherencia.describir(pedir(1, echar(1)), inicio)).toBe('El núcleo 1 echa la línea 1');
    expect(motorDeCoherencia.describir({ tipo: 'empezar', nucleo: 7 }, inicio)).toBe(
      'El núcleo 7 ya ha terminado',
    );
  });
});

describe('lo que no se puede hacer', () => {
  const inicio = motorDeCoherencia.iniciar(configurar('mesi'));

  it.each([
    [{ tipo: 'entregar' }, 'No hay ningún mensaje de camino.'],
    [pedir(2, leer()), 'No hay ningún núcleo 2. Van del 0 al 1.'],
    [pedir(-1, leer()), 'No hay ningún núcleo -1. Van del 0 al 1.'],
    [pedir(0, leer(2)), 'Esa variable no existe en esta escena.'],
    [pedir(0, escribir(0.5)), 'En esa variable solo cabe un número entero.'],
  ] as const)('%o: el estado no cambia, y se dice por qué', (accion, porque) => {
    expect(motorDeCoherencia.reducir(inicio, accion).estado).toBe(inicio);
    expect(narrado(inicio, accion)).toBe(porque);
  });
});

describe('las configuraciones que no valen', () => {
  const BUENA = configurar('mesi');
  it.each([
    [{ ...BUENA, programas: [] }, ['Tiene que haber entre 1 y 4 núcleos.']],
    [{ ...BUENA, programas: [[], [], [], [], []] }, ['Tiene que haber entre 1 y 4 núcleos.']],
    [{ ...BUENA, variables: [] }, ['Hace falta alguna variable.']],
    [
      { ...BUENA, variables: [{ nombre: 'a', byte: 4 }] },
      ['Cada variable tiene que empezar en un múltiplo de 8.'],
    ],
    [
      { ...BUENA, variables: [{ nombre: 'a', byte: -8 }] },
      ['Cada variable tiene que empezar en un múltiplo de 8.'],
    ],
    [{ ...BUENA, variables: [{ nombre: 'a', byte: 256 }] }, ['Las variables tienen que caber en 4 líneas.']],
    [{ ...BUENA, variables: [A, A] }, ['Dos variables no pueden ocupar el mismo sitio.']],
    [
      { ...BUENA, programas: [[leer(2)], []], turnos: [0] },
      ['Hay una operación con una variable que no existe.'],
    ],
    [
      { ...BUENA, programas: [[leer()], []] },
      ['El núcleo 0 tiene que salir en los turnos una vez por cada operación.'],
    ],
    [{ ...BUENA, turnos: [3] }, ['En los turnos hay un núcleo que no existe.']],
  ])('%#: se dice qué hay que cambiar', (configuracion, defectos) => {
    expect(defectosDe(configuracion)).toEqual(defectos);
    expect(() => motorDeCoherencia.iniciar(configuracion)).toThrow(defectos[0]);
  });

  it('una que vale no tiene defectos, tampoco en los límites', () => {
    const justa = configurar('mesi', 4, [A, { nombre: 'z', byte: 248 }]);
    expect(defectosDe(justa)).toEqual([]);
    expect(motorDeCoherencia.iniciar(justa).sistema.memoria).toHaveLength(4);
  });
});

describe('los invariantes saben ver un fallo', () => {
  const bueno = tras(configurar('directorio'), [0, escribir(5)]);
  const estropeado = (cambio: (estado: Estado) => Estado): readonly string[] =>
    invariantes.filter(({ seCumple }) => !seCumple(cambio(bueno))).map(({ nombre }) => nombre);
  const conCopias = (estado: Estado, copias: Estado['sistema']['copias']): Estado => ({
    ...estado,
    sistema: { ...estado.sistema, copias },
  });
  const suya = bueno.sistema.copias[0] ?? [];

  it('no se quejan de un estado bueno', () => {
    expect(estropeado((estado) => estado)).toEqual([]);
  });

  it('dos cachés en M', () => {
    expect(estropeado((estado) => conCopias(estado, [suya, suya]))).toEqual([
      'de cada línea hay un solo escritor o muchos lectores',
      'como mucho una caché responde de cada línea',
      'el directorio tiene apuntado quién tiene cada línea, y nadie más',
    ]);
  });

  it('una copia vieja que se puede leer', () => {
    const vieja = [
      {
        estado: 'S' as const,
        datos: [
          { valor: 0, version: 0 },
          { valor: 0, version: 0 },
        ],
      },
    ];
    expect(estropeado((estado) => conCopias(estado, [vieja, []]))).toEqual([
      'quien puede leer una línea ve lo último que se escribió en ella',
      'lo último que se escribió está siempre en alguna caché, en la memoria o de camino',
      'si ninguna caché responde de una línea, la memoria tiene lo último que se escribió',
      'el directorio tiene apuntado quién tiene cada línea, y nadie más',
    ]);
  });
});
