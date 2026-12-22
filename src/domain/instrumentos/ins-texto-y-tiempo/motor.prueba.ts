import { describe, expect, it } from 'vitest';
import { escenas } from './escenas.ts';
import { mesaDeTextoYTiempo } from './instrumento.ts';
import { ELECCIONES } from './programas.ts';
import { motor, type Accion, type Configuracion, type Estado } from './motor.ts';
import { vecesQueSeLlama } from './rotulos.ts';

interface Dado {
  readonly estado: Estado;
  readonly texto: string;
}

/** Aplica unas acciones, o las del piloto si no se dan, y apunta cómo se cuenta cada una. */
function recorrer(configuracion: Configuracion, acciones?: readonly Accion[]): readonly Dado[] {
  const dados: Dado[] = [{ estado: motor.iniciar(configuracion), texto: '' }];
  for (let lugar = 0; lugar < 60; lugar += 1) {
    const { estado } = dados.at(-1) ?? { estado: motor.iniciar(configuracion) };
    const accion = acciones === undefined ? motor.siguiente(estado) : acciones[lugar];
    if (accion === null || accion === undefined) break;
    const { estado: nuevo, sucesos } = motor.reducir(estado, accion);
    dados.push({ estado: nuevo, texto: sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ') });
  }
  return dados;
}

const final = (dados: readonly Dado[]): Estado => {
  const ultimo = dados.at(-1);
  if (ultimo === undefined) throw new Error('No ha pasado nada');
  return ultimo.estado;
};

const examinar = (estado: Estado, id: string) => {
  const pieza = motor.examinar(estado, id);
  if (pieza === null) throw new Error(`Falta ${id}`);
  return pieza;
};

const programa = (cual: 'dos-llamadas' | 'recuerda' | 'solar' | 'colgante' | 'fuga'): Configuracion => ({
  clase: 'programa',
  programa: cual,
});
const parentesis = (zona: 'pila' | 'dinamica'): Configuracion => ({ clase: 'parentesis', zona });
const ELECCION_COLGANTE = {
  lenguaje: 'cpp',
  lugar: 'dentro',
  como: 'corriente',
  empieza: 'con-un-numero',
  devuelve: 'direccion',
  libera: false,
} as const;
const PASO = { tipo: 'paso' } as const;
const pide = (bloque: 'a' | 'b' | 'c') => ({ tipo: 'pide', bloque }) as const;
const devuelve = (bloque: 'a' | 'b' | 'c') => ({ tipo: 'devuelve', bloque }) as const;

describe('lo que se cuenta', () => {
  it('dos llamadas, paso a paso', () => {
    expect(recorrer(programa('dos-llamadas')).map(({ texto }) => texto)).toEqual([
      '',
      'Empieza `main`.',
      '`main` llama a `contar`.',
      'Empieza la 1.ª llamada a `contar`. Ya existe `x`, sin valor todavía.',
      '`x` vale ahora 0.',
      '`x` vale ahora 1.',
      'Se acaba `x`. `contar` vuelve y devuelve 1.',
      'Se imprime `1`.',
      '`main` llama a `contar`.',
      'Empieza la 2.ª llamada a `contar`. Ya existe `x`, sin valor todavía.',
      '`x` vale ahora 0.',
      '`x` vale ahora 1.',
      'Se acaba `x`. `contar` vuelve y devuelve 1.',
      'Se imprime `1`.',
      '`main` termina.',
      'El programa termina.',
    ]);
  });

  it('un puntero colgante, hasta donde la norma deja de hablar', () => {
    expect(
      recorrer(programa('colgante'))
        .slice(4)
        .map(({ texto }) => texto),
    ).toEqual([
      '`x` vale ahora 42. `x` empieza a vivir.',
      'Se acaba `x`. `mala` vuelve y devuelve la dirección de `x`.',
      'Se copia una dirección que ya no vale, la de `x`. En C++, lo que pase al copiarla depende del compilador. `p` guarda ahora la dirección de `x`. `p` empieza a vivir.',
      'Se sigue un puntero hasta `x`, y allí ya no hay nada. Es comportamiento indefinido: desde aquí la norma no dice qué ocurre.',
    ]);
    const enC = recorrer({ clase: 'libre', ...ELECCION_COLGANTE, lenguaje: 'c' });
    expect(enC.at(-1)?.texto).toBe(
      'Se usa la dirección de `x`, que ya no existe. En C, no se puede ni copiar. Es comportamiento indefinido: desde aquí la norma no dice qué ocurre.',
    );
  });

  it('una fuga, en el paso en que ocurre', () => {
    const textos = recorrer(programa('fuga')).map(({ texto }) => texto);
    expect(textos[3]).toBe(
      'Empieza la 1.ª llamada a `apuntar`. `codigo` recibe 1. Ya hay sitio para `nota`, que aún no ha empezado a vivir.',
    );
    expect(textos[4]).toBe(
      '`new` reserva sitio para un `int`. `nota` guarda ahora la dirección del 1.er bloque de la línea 4. `nota` empieza a vivir.',
    );
    expect(textos[6]).toBe(
      'Se acaban `nota` y `codigo`. `apuntar` vuelve. Nadie guarda ya la dirección del 1.er bloque de la línea 4: sigue ahí, y nadie podrá liberarlo.',
    );
    expect(textos[7]).toBe('La ejecución sigue en `main`, donde se había quedado.');
    expect(textos.at(-1)).toBe(
      'El programa termina con memoria sin liberar que nadie podía alcanzar: 2 fugas.',
    );
  });

  it('dos faros en el mismo sitio', () => {
    const textos = recorrer(programa('solar')).map(({ texto }) => texto);
    expect(textos.slice(2, 13)).toEqual([
      'Se llama al constructor de `Faro` con el número 1.',
      'El faro 1 empieza a construirse sobre `solar`.',
      'Se imprime `se enciende el 1`.',
      'Acaba el constructor, y el faro 1 empieza a vivir.',
      '`a` guarda ahora la dirección del faro 1. `a` empieza a vivir.',
      'Se llama al destructor.',
      'Empieza el destructor, y el faro 1 deja de vivir. Su sitio sigue reservado.',
      'Se imprime `se apaga el 1`.',
      'Acaba el destructor.',
      'La ejecución sigue en `main`, donde se había quedado.',
      'Se llama al constructor de `Faro` con el número 2.',
    ]);
    expect(textos[13]).toBe(
      'El faro 2 empieza a construirse sobre `solar`, en el sitio que tuvo el faro 1. `a` lleva ahora al faro 2, porque está en el mismo sitio.',
    );
  });
});

describe('los tres bloques', () => {
  it('en la memoria dinámica se piden y se devuelven en cualquier orden, y el hueco se aprovecha', () => {
    const dados = recorrer(parentesis('dinamica'));
    expect(dados.map(({ texto }) => texto)).toEqual([
      '',
      'Empieza `main`.',
      '`malloc` reserva 24 bytes. `a` guarda ahora la dirección del bloque de la línea 5.',
      '`malloc` reserva 16 bytes. `b` guarda ahora la dirección del bloque de la línea 6.',
      '`free` libera el bloque de la línea 5: ya no existe.',
      '`malloc` reserva 8 bytes. `c` guarda ahora la dirección del bloque de la línea 8.',
      '`free` libera el bloque de la línea 6: ya no existe.',
      '`free` libera el bloque de la línea 8: ya no existe.',
      'Se acaban `c`, `b` y `a`. `main` termina.',
      'El programa termina.',
    ]);
    const memoria = dados.map(({ estado }) =>
      examinar(estado, 'memoria').partes.map((id) => examinar(estado, id).valor),
    );
    expect(memoria).toEqual([
      ['0 bytes'],
      ['0 bytes'],
      ['24 bytes', 'del 0 al 23'],
      ['40 bytes', 'del 0 al 23', 'del 24 al 39'],
      ['40 bytes', '24 bytes libres', 'del 24 al 39'],
      ['40 bytes', '16 bytes libres', 'del 0 al 7', 'del 24 al 39'],
      ['8 bytes', 'del 0 al 7'],
      ['0 bytes'],
      ['0 bytes'],
      ['0 bytes'],
    ]);
  });

  it('en la pila solo se puede cerrar el último, y nunca queda un hueco', () => {
    const conDos = final(recorrer(parentesis('pila'), [PASO, pide('a'), PASO, pide('b'), PASO]));
    expect(motor.alternativas?.(conDos)).toEqual([pide('c'), devuelve('b')]);
    const { estado, sucesos } = motor.reducir(conDos, devuelve('a'));
    expect(estado).toBe(conDos);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Eso no se puede pedir ni devolver ahora.',
    ]);
    const dados = recorrer(parentesis('pila'));
    for (const { estado: uno } of dados) {
      expect(examinar(uno, 'memoria').partes.some((id) => id.startsWith('memoria/hueco-'))).toBe(false);
    }
    expect(final(dados).maquina.final).toMatchObject({ clase: 'terminado', fugas: [] });
  });

  it('en la pila, abrir el bloque y pasar por su declaración son dos pasos', () => {
    const [, , abre, declara] = recorrer(parentesis('pila'));
    if (abre === undefined || declara === undefined) throw new Error('Faltan pasos');
    expect(abre.texto).toBe('Se abre un bloque. Ya existe `a`, sin valor todavía.');
    expect(abre.estado.maquina.objetos.map(({ sitio }) => sitio)).toEqual([{ desde: 2, hasta: null }]);
    // Hasta que no pase por ella no se puede elegir nada más.
    expect(motor.alternativas?.(abre.estado)).toEqual([PASO]);
    expect(declara.texto).toBe('La ejecución pasa por la línea 5.');
    expect(motor.alternativas?.(declara.estado)).toEqual([pide('b'), devuelve('a')]);
  });

  it('un puntero que se acaba de escribir tiene sitio desde que empezó main', () => {
    const estado = final(recorrer(parentesis('dinamica'), [PASO, pide('a'), pide('b')]));
    const punteros = estado.maquina.objetos.filter(({ tipo }) => tipo === 'char*');
    expect(punteros.map(({ sitio, vida }) => [sitio, vida])).toEqual([
      [
        { desde: 1, hasta: null },
        { desde: 1, hasta: null },
      ],
      [
        { desde: 1, hasta: null },
        { desde: 1, hasta: null },
      ],
    ]);
  });

  it('se puede acabar sin devolver nada, y eso es una fuga', () => {
    const estado = final(recorrer(parentesis('dinamica'), [PASO, pide('a'), { tipo: 'acaba' }, PASO]));
    expect(estado.maquina.final).toMatchObject({ clase: 'terminado', fugas: [2] });
  });

  it('dice qué va a pasar con cada cosa que se puede elegir', () => {
    const queSePuede = (zona: 'pila' | 'dinamica') => {
      const hasta = zona === 'pila' ? [PASO, pide('a'), PASO] : [PASO, pide('a')];
      const estado = final(recorrer(parentesis(zona), hasta));
      return motor.alternativas?.(estado).map((accion) => motor.describir(accion, estado));
    };
    expect(queSePuede('pila')).toEqual([
      'Se abre un bloque con `b`, de 16 bytes',
      'Se cierra el bloque de `a`',
    ]);
    expect(queSePuede('dinamica')).toEqual([
      'Se piden 16 bytes para `b`',
      'Se libera `a`',
      'Se cierra `main`',
    ]);
  });

  it('no hace caso de lo que no procede, y dice por qué', () => {
    const porque = (estado: Estado, accion: Accion) => {
      const { estado: despues, sucesos } = motor.reducir(estado, accion);
      expect(despues).toBe(estado);
      return sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
    };
    const [inicio] = recorrer(parentesis('dinamica'), []);
    if (inicio === undefined) throw new Error('Falta el principio');
    expect(porque(inicio.estado, pide('a'))).toContain('Antes tiene que acabar');
    expect(porque(final(recorrer(parentesis('dinamica'), [PASO])), PASO)).toContain('Antes tiene que acabar');
    expect(porque(final(recorrer(programa('fuga'))), PASO)).toContain('ha terminado');
  });
});

describe('lo que contesta cada pieza', () => {
  const enElPaso = (cual: Parameters<typeof programa>[0], paso: number): Estado => {
    const dado = recorrer(programa(cual))[paso];
    if (dado === undefined) throw new Error(`No se llega al paso ${paso}`);
    return dado.estado;
  };

  it('un mismo nombre se refiere a un objeto distinto en cada llamada, y a ninguno entre las dos', () => {
    const alli = [4, 7, 10].map((paso) => {
      const { valor, relaciones } = examinar(enElPaso('dos-llamadas', paso), 'uso/contar/1/0');
      return [valor, relaciones.filter(({ tipo }) => tipo === 'apunta').map(({ hacia }) => hacia)];
    });
    expect(alli).toEqual([
      ['se refiere a `x` de la 1.ª llamada a `contar`', ['objeto-1']],
      ['ahora no se refiere a nada', []],
      ['se refiere a `x` de la 2.ª llamada a `contar`', ['objeto-2']],
    ]);
  });

  it('las piezas cuelgan de donde cuelgan en el programa', () => {
    const estado = enElPaso('dos-llamadas', 10);
    expect(motor.piezas(estado)).toEqual(['texto', 'llamada-1', 'salida']);
    expect(examinar(estado, 'llamada-1').partes).toEqual(['llamada-2', 'llamada-3']);
    expect(examinar(estado, 'llamada-3')).toMatchObject({ padre: 'llamada-1', partes: ['objeto-2'] });
    expect(examinar(estado, 'llamada-1').valor).toBe('esperando');
    expect(examinar(estado, 'llamada-2').valor).toBe('ha vuelto');
    expect(examinar(estado, 'llamada-3').valor).toBe('en marcha');
    expect(examinar(estado, 'linea-11').valor).toBe(
      '`printf("%d\\n", contar());` · espera a que vuelva una llamada',
    );
    expect(examinar(estado, 'linea-4').valor).toMatch(/^`[^`]+` · la ejecución está aquí$/u);
    expect(examinar(estado, 'linea-4').partes).toEqual(['uso/contar/0/0']);
    expect(motor.examinar(estado, 'linea-2')).toBeNull();
    expect(motor.examinar(estado, 'objeto-9')).toBeNull();
    expect(motor.examinar(estado, 'llamada-9')).toBeNull();
    expect(motor.examinar(estado, 'memoria')).toBeNull();
    expect(motor.examinar(estado, 'nombre/nadie')).toBeNull();
    expect(motor.examinar(estado, 'cualquiera')).toBeNull();
  });

  it('el ámbito de un nombre dice sus líneas, su enlace y su duración', () => {
    const { valor, cifras } = examinar(enElPaso('recuerda', 0), 'nombre/azar/0');
    expect(valor).toBe('líneas 4 a 7');
    expect(cifras?.map(({ nombre, valor: suyo }) => [nombre, suyo])).toEqual([
      ['Se declara en', 'línea 4'],
      ['Enlace', 'ninguno: nadie más puede nombrarla'],
      ['Duración del almacenamiento', 'estática'],
    ]);
  });

  it('una flecha sigue saliendo aunque lo que había al otro lado haya acabado', () => {
    const colgante = final(recorrer({ clase: 'libre', ...ELECCION_COLGANTE }));
    const p = colgante.maquina.objetos.find(({ tipo }) => tipo === 'int*');
    const flecha = examinar(colgante, `objeto-${p?.id ?? 0}/flecha`);
    expect(flecha.valor).toBe('lleva a donde estuvo `x`');
    expect(flecha.explicacion).toContain('puntero colgante');
    const [x] = flecha.relaciones;
    expect(examinar(colgante, x?.hacia ?? '')).toMatchObject({ valor: 'ya no existe' });
  });

  it('de lo que ya acabó dice si puede haber otro: una variable con static es siempre la misma', () => {
    const acabada = (cual: 'dos-llamadas' | 'recuerda') =>
      examinar(final(recorrer(programa(cual))), 'objeto-1').explicacion;
    expect(acabada('dos-llamadas')).toContain('Si se vuelve a entrar en su bloque, habrá otro');
    expect(acabada('recuerda')).toBe('Su sitio existe desde antes de `main` hasta que el programa termina.');
  });

  it('cita la norma del lenguaje en el que está escrito el programa', () => {
    const citas = (estado: Estado, ...ids: readonly string[]) =>
      ids.map((id) => {
        const { cita } = examinar(estado, id);
        return `${cita?.recurso.includes('c23') === true ? 'C' : 'C++'} ${cita?.lugar ?? ''}`;
      });
    const enCpp = final(recorrer(programa('fuga')));
    const dentro = (nombre: string): string => {
      const una = enCpp.maquina.analisis.declaraciones.find((otra) => otra.nombre === nombre);
      return `nombre/${una?.id ?? ''}`;
    };
    expect(citas(enCpp, dentro('nota'), dentro('codigo'))).toEqual([
      'C++ §6.4.2, párr. 1, y §6.4.3',
      'C++ §6.4.2, párr. 1, y §6.4.4',
    ]);
    const deArchivo = final(recorrer(programa('solar')));
    expect(citas(deArchivo, 'nombre/archivo/0', 'objeto-1')).toEqual([
      'C++ §6.4.2, párr. 1, y §6.4.6',
      'C++ §6.7.3, §6.7.5 y §6.9.3.2, párr. 2',
    ]);
    const enC = final(recorrer(parentesis('dinamica'), [PASO, pide('a')]));
    expect(citas(enC, 'nombre/main/0', 'objeto-1', 'objeto-2')).toEqual([
      'C §6.2.1, párr. 4 y 7',
      'C §6.2.4',
      'C §6.2.4 y §7.24.3',
    ]);
  });

  it('que nadie llegue a un bloque lo dice el modelo, no la norma', () => {
    const estado = final(recorrer(programa('fuga')));
    const cifras = estado.maquina.objetos
      .filter(({ inalcanzableDesde }) => inalcanzableDesde !== null)
      .map(({ id }) =>
        examinar(estado, `objeto-${id}`).cifras?.find(({ nombre }) => nombre === 'Nadie llega a él'),
      );
    expect(cifras).toHaveLength(2);
    expect(cifras.map((cifra) => cifra?.categoria)).toEqual(['ilustracion', 'ilustracion']);
  });

  it('cuenta en qué lugar se imprime cada línea', () => {
    const { estado } = recorrer(programa('recuerda')).at(-1) ?? { estado: enElPaso('recuerda', 0) };
    expect([1, 2].map((lugar) => examinar(estado, `salida/${lugar}`).nombre)).toEqual([
      'Lo que se imprime en 1.er lugar',
      'Lo que se imprime en 2.º lugar',
    ]);
  });

  it('un faro es parte de su almacén, y entre los dos faros el almacén sigue ahí', () => {
    const entreLosDos = enElPaso('solar', 11);
    const [solar] = entreLosDos.maquina.objetos;
    expect(solar?.tipo).toBe('almacen');
    expect(examinar(entreLosDos, 'objeto-1').valor).toBe('4 bytes');
    const [faro = ''] = examinar(entreLosDos, 'objeto-1').partes;
    expect(examinar(entreLosDos, faro)).toMatchObject({
      padre: 'objeto-1',
      nombre: 'El faro 1',
      valor: 'ha muerto',
    });
  });

  it('la salida junta lo que se ha impreso', () => {
    expect(examinar(enElPaso('dos-llamadas', 1), 'salida').valor).toBe('nada todavía');
    const alFinal = enElPaso('dos-llamadas', 13);
    expect(examinar(alFinal, 'salida')).toMatchObject({ valor: '1 · 1', partes: ['salida/1', 'salida/2'] });
    expect(examinar(alFinal, 'salida/2')).toMatchObject({ padre: 'salida', valor: '1' });
    expect(motor.examinar(alFinal, 'salida/3')).toBeNull();
  });
});

describe('la escena en la que se elige todo', () => {
  it.each(ELECCIONES.map((eleccion) => [Object.values(eleccion).join(' '), eleccion] as const))(
    'llega a un final: %s',
    (_, eleccion) => {
      const dados = recorrer({ clase: 'libre', ...eleccion });
      const { maquina } = final(dados);
      expect(maquina.final).not.toBeNull();
      if (maquina.final?.clase !== 'no-compila') return;
      expect(dados).toHaveLength(1);
      const linea = maquina.final.errores[0]?.linea ?? 0;
      expect(examinar(final(dados), `linea-${linea}`).valor).toMatch(/· no compila$/u);
      expect(examinar(final(dados), `linea-${linea}`).explicacion).toContain('GCC lo dice así');
    },
  );

  it('se consiguen las tres casillas malas del capítulo', () => {
    const finales = ELECCIONES.map((eleccion) => final(recorrer({ clase: 'libre', ...eleccion })).maquina);
    const motivos = finales.map((maquina) =>
      maquina.final?.clase === 'indefinido' ? maquina.final.motivo : maquina.final?.clase,
    );
    // El nombre se ve y no hay nada vivo; hay algo vivo y no se llega; la flecha acaba donde ya no hay barra.
    expect(motivos).toContain('lectura-fuera-de-vida');
    expect(finales.some(({ final: suyo }) => suyo?.clase === 'terminado' && suyo.fugas.length > 0)).toBe(
      true,
    );
    expect(motivos).toContain('indireccion-invalida');
    expect(motivos).toContain('puntero-colgante');
  });
});

describe('las escenas', () => {
  it('son las que cita el capítulo', () => {
    expect(escenas.map(({ id }) => id)).toEqual([
      'dos-llamadas',
      'recuerda',
      'parentesis',
      'solar',
      'colgante-y-fuga',
      'libre',
    ]);
    expect(mesaDeTextoYTiempo.ficha.id).toBe(motor.id);
  });

  // La tira cuenta lo que se ha pedido y el dibujo pone cada cosa en la columna de su paso. Si no van a la par, lo
  // dibujado va por detrás de lo que se cuenta, y nada más lo nota.
  it.each(
    escenas.flatMap(({ id, configuracion, comparar, preparacion = [] }) =>
      [
        configuracion,
        ...(comparar === undefined ? [] : [comparar.configuracion]),
        ...(configuracion.clase === 'parentesis' ? [parentesis('pila')] : []),
      ].map((una) => [`${id}, ${Object.values(una).join(' ')}`, una, preparacion] as const),
    ),
  )('cada paso de la tira es una columna del dibujo: %s', (_, configuracion, preparacion) => {
    let estado = final(recorrer(configuracion, preparacion));
    for (let marca = 0; ; marca += 1) {
      expect(estado.maquina.paso).toBe(marca);
      const accion = motor.siguiente(estado);
      if (accion === null) break;
      const { estado: despues, sucesos } = motor.reducir(estado, accion);
      expect(sucesos).not.toHaveLength(0);
      estado = despues;
    }
  });

  it('sabe cuántas veces se llama a cada función leyendo el programa', () => {
    const { maquina } = motor.iniciar(programa('recuerda'));
    expect(vecesQueSeLlama(maquina.programa, 'azar')).toBe(4);
    expect(vecesQueSeLlama(maquina.programa, 'main')).toBe(1);
    expect(vecesQueSeLlama(maquina.programa, 'nadie')).toBe(0);
  });
});
