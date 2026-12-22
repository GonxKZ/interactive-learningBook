import { describe, expect, it } from 'vitest';
import { configurar, de, ejecutar, enMemoria, leer, traza, UNICOS } from './_pruebas/programas.ts';
import { conjuntosDe } from './conjuntos.ts';
import { escenas } from './escenas.ts';
import { motorDeCuatroManeras as motor } from './motor.ts';
import type { Accion, Estado, Instruccion, Lenguaje } from './tipos.ts';

const AVANZAR: Accion = { tipo: 'avanzar' };
const ENTERA: Accion = { tipo: 'instruccion-entera' };
const PASA: Accion = { tipo: 'pasa-el-recolector' };
const escribir = (instruccion: Instruccion): Accion => ({ tipo: 'escribir', instruccion });
const TODOS = ['c', 'cpp', 'java', 'python', 'rust'] as const;

describe('lo que se dice de Python y de Java', () => {
  it('en un ciclo, el puntero sigue ahí y el objeto se va: ninguno de los dos promete que lo conserva', () => {
    const programa = '{ a* b* a.izq=b b.izq=a } gc';
    const antes = ejecutar(configurar(['cpp', 'rust', 'python', 'java'], programa), 6);
    const dice = (lenguaje: Lenguaje): string | undefined =>
      motor.examinar(antes, `${lenguaje}/objeto-b/izq`)?.relaciones[0]?.explicacion;
    expect(dice('cpp')).toBe('Mientras exista, `a` no se libera.');
    expect(dice('rust')).toBe('Mientras exista, `a` no se libera.');
    expect(dice('python')).toBe('Mientras exista, el contador de `a` no llega a cero.');
    expect(dice('java')).toBe('Mientras el programa pueda llegar a `a` por aquí, no se libera.');
  });

  it('las variables de Python no se acaban en ninguna llave: las borra el programa', () => {
    const estado = ejecutar(configurar(['python'], '{ a* b*'), 3);
    expect(motor.examinar(estado, 'python/marco-1')?.explicacion).toBe(
      'Python no tiene bloques: al acabar, el programa las borra con `del`.',
    );
  });
});

describe('cuándo se destruye cada cosa', () => {
  const programa = '{ a^ b^ c^ a.izq<-b a.der<-c }';
  const unicos = configurar(['cpp'], programa, { clase: UNICOS });

  it('C++ destruye los campos al revés de como se declaran y Rust en el mismo orden', () => {
    expect(traza(unicos, 'cpp')).toBe('~a ~c -c ~b -b -a');
    expect(traza(unicos, 'rust')).toBe('~a ~b -b ~c -c -a');
  });

  it('las variables de un bloque se destruyen al revés de como se declaran, y Python las borra en orden', () => {
    const sueltas = configurar(['cpp'], '{ a* b* }');
    expect(traza(sueltas, 'cpp')).toBe('~b -b ~a -a');
    expect(traza(sueltas, 'rust')).toBe('~b -b ~a -a');
    expect(traza(sueltas, 'python')).toBe('~a -a ~b -b');
  });

  it('C los pierde y Java los deja como basura', () => {
    expect(traza(unicos, 'c')).toBe('?abc');
    expect(traza(unicos, 'java')).toBe('?abc');
  });

  it('asignar suelta lo que hubiera antes', () => {
    const otro = configurar(['cpp'], 'a*x a*y !a');
    expect(traza(otro, 'cpp')).toBe('~x -x =y ~y -y');
    expect(traza(otro, 'python')).toBe('~x -x =y ~y -y');
    expect(traza(otro, 'java')).toBe('?x =y');
  });
});

describe('los contadores', () => {
  const cuentas = (estado: Estado, lenguaje: Lenguaje) =>
    de(estado, lenguaje).objetos.map((uno) => uno.cuentas);

  it('suben con cada dueño y bajan cuando se va', () => {
    const configuracion = configurar(['cpp', 'python', 'rust'], 'a* b=a c<-b w~a -a');
    expect(cuentas(ejecutar(configuracion, 2), 'cpp')).toEqual([{ fuertes: 2, debiles: 0 }]);
    // Mover no cambia el contador, salvo en Python, donde la variable de antes sigue apuntando.
    expect(cuentas(ejecutar(configuracion, 3), 'cpp')).toEqual([{ fuertes: 2, debiles: 0 }]);
    expect(cuentas(ejecutar(configuracion, 3), 'python')).toEqual([{ fuertes: 3, debiles: 0 }]);
    expect(cuentas(ejecutar(configuracion, 4), 'rust')).toEqual([{ fuertes: 2, debiles: 1 }]);
    expect(cuentas(ejecutar(configuracion, 5), 'cpp')).toEqual([{ fuertes: 1, debiles: 1 }]);
    expect(cuentas(ejecutar(configuracion, 5), 'python')).toEqual([{ fuertes: 2, debiles: 0 }]);
  });

  it('ni C, ni Java, ni un dueño único llevan cuenta', () => {
    expect(cuentas(ejecutar(configurar(['c', 'java'], 'a* b=a'), 2), 'java')).toEqual([null]);
    expect(cuentas(ejecutar(configurar(['cpp'], 'a^'), 1), 'cpp')).toEqual([null]);
  });

  it('un puntero débil no retrasa el destructor, pero retiene la memoria si va junta', () => {
    const configuracion = configurar(['cpp'], 'a* w~a -a !w -w');
    expect(traza(configuracion, 'cpp')).toBe('~a …a =nada -a');
    expect(traza(configuracion, 'rust')).toBe('~a …a =nada -a');
    expect(traza({ ...configuracion, juntos: false }, 'cpp')).toBe('~a -a =nada *a');
    // Se devuelve con el último que mira, no con el primero.
    expect(traza(configurar(['rust'], 'a* w~a v~w -a -v !w -w'), 'rust')).toBe('~a …a =nada -a');
  });

  it('sin nadie que mire, el bloque de control se va con el objeto', () => {
    const configuracion = configurar(['cpp'], 'a* -a', { juntos: false });
    expect(traza(configuracion, 'cpp')).toBe('~a -a *a');
    expect(de(ejecutar(configuracion), 'cpp').trabajo).toEqual({
      pedidas: 2,
      liberadas: 2,
      cambiosDeContador: 1,
      recorridos: 0,
    });
  });

  it('un objeto que se mira a sí mismo devuelve su memoria una sola vez', () => {
    expect(traza(configurar(['cpp'], 'a* a.der~a -a'), 'cpp')).toBe('~a -a');
  });

  it('en C++ compartir lo que ya se comparte no toca el contador', () => {
    const configuracion = configurar(['cpp', 'rust'], 'a* b=a b=a');
    const estado = ejecutar(configuracion, 3);
    expect(de(estado, 'cpp').trabajo.cambiosDeContador).toBe(1);
    expect(de(estado, 'rust').trabajo.cambiosDeContador).toBe(3);
  });

  it('mirar a través de un puntero débil cuenta uno más mientras dura', () => {
    const estado = ejecutar(configurar(['cpp', 'python'], 'a* w~a !w'), 3);
    expect(de(estado, 'cpp').trabajo.cambiosDeContador).toBe(3);
    expect(de(estado, 'python').trabajo.cambiosDeContador).toBe(0);
  });
});

describe('los ciclos', () => {
  const ciclo = 'a* b* a.izq=b b.izq=a -a -b';

  it('se pierden con contadores y se los lleva un recolector', () => {
    expect(traza(configurar(['cpp'], `${ciclo} gc`), 'cpp')).toBe('?ab');
    expect(traza(configurar(['rust'], ciclo), 'rust')).toBe('?ab');
    expect(traza(configurar(['python'], `${ciclo} gc`), 'python')).toBe('?ab gc(ab)');
    expect(traza(configurar(['java'], `${ciclo} gc`), 'java')).toBe('?ab gc(ab)');
  });

  it('mientras se pueda llegar a ellos con un puntero débil, C++ no los da por perdidos', () => {
    const configuracion = configurar(['cpp', 'java'], 'a* b* w~a a.izq=b b.izq=a -a -b !w -w');
    expect(traza(configuracion, 'cpp')).toBe('=a ?ab');
    expect(traza(configuracion, 'java')).toBe('?ab =a');
  });

  it('el recolector de Python descuenta los punteros que se lleva', () => {
    const estado = ejecutar(configurar(['python'], 'v* a* a.izq=a b* b.izq=v -a gc'), 7);
    expect(de(estado, 'python').objetos.map(({ id, cuentas }) => [id, cuentas?.fuertes])).toEqual([
      ['v', 2],
      ['a', 0],
      ['b', 1],
    ]);
  });

  it('un dueño único que se guarda a sí mismo se pierde, y Rust no lo deja compilar', () => {
    const configuracion = configurar(['cpp', 'rust'], 'a^ a.izq<-a', { clase: UNICOS });
    expect(traza(configuracion, 'cpp')).toBe('?a');
    const estado = ejecutar(configuracion);
    expect(estado.errores.map(({ codigo }) => codigo)).toEqual(['E0505']);
    expect(de(estado, 'rust').objetos).toEqual([]);
  });
});

describe('lo que falla', () => {
  it('usar lo que ya no está, en C y en C++', () => {
    expect(traza(configurar(['c'], 'a^ r&a free:a !r'), 'c')).toBe('-a !uso-despues-de-liberar');
    expect(traza(configurar(['cpp'], 'a^ r&a -a !r'), 'cpp')).toBe('~a -a !uso-despues-de-liberar');
    expect(traza(configurar(['cpp'], 'a* b* r&a -a r.izq=b'), 'cpp')).toBe('~a -a !uso-despues-de-liberar');
    expect(traza(configurar(['java'], 'a^ r&a -a !r'), 'java')).toBe('=a');
  });

  it('en C nadie comprueba un puntero débil', () => {
    expect(traza(configurar(['c'], 'a* w~a free:a !w'), 'c')).toBe('-a !uso-despues-de-liberar');
  });

  it('liberar dos veces', () => {
    expect(traza(configurar(['c'], 'a* b=a free:a free:b'), 'c')).toBe('-a !liberado-dos-veces');
    expect(traza(configurar(['c'], 'a* -a free:a'), 'c')).toBe('?a');
    expect(traza(configurar(['cpp'], 'a* free:a'), 'cpp')).toBe('~a -a');
  });

  it('en C se libera también lo que hay en un campo', () => {
    expect(traza(configurar(['c'], 'a* b* a.izq<-b free:a.izq free:a'), 'c')).toBe('-b -a');
    expect(traza(configurar(['c'], 'a* -a free:a.izq'), 'c')).toBe('?a !puntero-nulo');
  });

  it('seguir un puntero nulo', () => {
    expect(traza(configurar(['java'], 'a* b* -a a.izq=b !b'), 'java')).toBe('?a !puntero-nulo');
    expect(traza(configurar(['cpp'], 'a* b<-a !a.izq'), 'cpp')).toBe('!puntero-nulo');
    expect(traza(configurar(['cpp'], 'a* b<-a !a'), 'cpp')).toBe('=nada ~a -a');
  });

  it('en Python no hay referencias débiles a nada', () => {
    expect(traza(configurar(['python'], 'a* -a w~a'), 'python')).toBe('~a -a !puntero-nulo');
    expect(traza(configurar(['java'], 'a* -a w~a !w'), 'java')).toBe('?a =nada');
    expect(traza(configurar(['python'], 'a* w~a -w v~w !v'), 'python')).toBe('=nada ~a -a');
  });

  it('quien falla se para y los demás siguen', () => {
    const estado = ejecutar(configurar(['cpp', 'java'], 'a^ r&a -a !r b* !b'));
    expect(de(estado, 'cpp').objetos.map(({ id }) => id)).toEqual(['a']);
    expect(de(estado, 'java').objetos.map(({ id }) => id)).toEqual(['a', 'b']);
    expect(estado.terminado).toBe(true);
  });
});

describe('cuando falta sitio', () => {
  const memoria = { memoria: 8 };

  it('Java recolecta antes de rendirse, y los demás no', () => {
    // Al crear `c`, la variable todavía sujeta `b`.
    const tira = 'p*a p*b p*c !p';
    expect(traza(configurar(['java'], tira, memoria), 'java')).toBe('?a gc(a) ?b =c');
    expect(traza(configurar(['java'], 'a* b* c*', memoria), 'java')).toBe('gc() !sin-memoria');
    const cicloDePython = 'a* a.izq=a -a b* c*';
    expect(traza(configurar(['python'], cicloDePython, memoria), 'python')).toBe('?a !sin-memoria');
    expect(traza(configurar(['java'], cicloDePython, memoria), 'java')).toBe('?a gc(a)');
  });

  it('cabe justo lo que cabe', () => {
    expect(traza(configurar(['cpp'], 'a* b*', memoria), 'cpp')).toBe('~b -b ~a -a');
    const grande: Instruccion = { tipo: 'crear', variable: 'a', objeto: 'a', vinculo: 'unico', tamano: 9 };
    expect(traza(configurar(['cpp'], [grande], memoria), 'cpp')).toBe('!sin-memoria');
  });

  it('los archivos no son memoria: el recolector no pasa porque falten', () => {
    const abrir = (objeto: string): Instruccion => ({
      tipo: 'crear',
      variable: 'f',
      objeto,
      vinculo: 'unico',
      archivo: true,
    });
    const programa = ['a', 'b', 'c'].map(abrir);
    const configuracion = configurar(['java'], programa, { archivos: 2 });
    expect(traza(configuracion, 'java')).toBe('?a !demasiados-archivos');
    expect(traza(configuracion, 'python')).toBe('~a -a ~b -b ~c -c');
    const aMano = [abrir('a'), ...leer('free:f'), abrir('b')];
    expect(traza(configurar(['c'], aMano, { archivos: 1 }), 'c')).toBe('-a !demasiados-archivos');
    const recogido = [abrir('a'), ...leer('-f gc'), abrir('b')];
    expect(traza(configurar(['java'], recogido, { archivos: 1 }), 'java')).toBe('?a gc(a)');
  });
});

describe('los cuatro conjuntos', () => {
  const ver = (programa: string, lineas: number, lenguaje: Lenguaje) => {
    const estado = ejecutar(configurar([lenguaje], programa), lineas);
    return conjuntosDe(estado, de(estado, lenguaje));
  };

  it('lo que se va a usar, lo que se alcanza, lo que se sujeta y lo que ocupa no son lo mismo', () => {
    const programa = 'a* b* a.izq=b b.izq=a -a -b c* d* !d';
    expect(ver(programa, 8, 'cpp')).toEqual({
      usara: ['d'],
      alcanza: ['c', 'd'],
      sujetan: ['a', 'b', 'c', 'd'],
      ocupan: ['a', 'b', 'c', 'd'],
    });
    expect(ver(programa, 8, 'java').sujetan).toEqual([]);
    expect(ver(programa, 8, 'c').sujetan).toEqual([]);
  });

  it('un objeto destruido que retiene su memoria ocupa, pero ni se alcanza ni se sujeta', () => {
    expect(ver('a* w~a -a !w', 3, 'cpp')).toEqual({ usara: [], alcanza: [], sujetan: [], ocupan: ['a'] });
  });

  it('un puntero débil alcanza en C++ y no cuenta en Java', () => {
    const programa = 'a* a.izq=a w~a -a !w';
    expect(ver(programa, 4, 'cpp').alcanza).toEqual(['a']);
    expect(ver(programa, 4, 'java')).toEqual({ usara: ['a'], alcanza: [], sujetan: [], ocupan: ['a'] });
  });

  it('un programa de Rust que no compila no va a usar nada', () => {
    const estado = motor.iniciar(configurar(['rust', 'cpp'], '{ a* -a !a } b* !b'));
    expect(conjuntosDe(estado, de(estado, 'rust')).usara).toEqual([]);
    expect(conjuntosDe(estado, de(estado, 'cpp')).usara).toEqual(['b']);
  });

  it('al acabar ya no se va a usar nada', () => {
    expect(ver('a* !a', 3, 'java')).toEqual({ usara: [], alcanza: [], sujetan: [], ocupan: ['a'] });
  });
});

describe('ir paso a paso', () => {
  it('cada paso hace una cosa en cada lenguaje, y la línea siguiente espera a todos', () => {
    let estado = motor.iniciar(configurar(['cpp', 'java'], '{ a* b* } c*'));
    for (let paso = 0; paso < 4; paso += 1) ({ estado } = motor.reducir(estado, AVANZAR));
    expect(de(estado, 'cpp').pendientes).toEqual([
      { tipo: 'variable', nombre: 'a' },
      { tipo: 'liberar', objeto: 'b' },
    ]);
    expect(estado.siguiente).toBe(4);
    expect(de(estado, 'java').marcos).toHaveLength(1);
    const { estado: despues } = motor.reducir(estado, ENTERA);
    expect(despues.siguiente).toBe(4);
    expect(de(despues, 'cpp').pendientes).toEqual([]);
    expect(motor.reducir(despues, ENTERA).estado.siguiente).toBe(5);
  });

  it('una línea entera acaba igual que sus pasos', () => {
    const configuracion = configurar(TODOS, 'a* b* a.izq=b -b { c* c.izq=a } -a');
    let aPasos = motor.iniciar(configuracion);
    while (!aPasos.terminado) ({ estado: aPasos } = motor.reducir(aPasos, AVANZAR));
    expect(ejecutar(configuracion)).toEqual(aPasos);
  });

  it('en la primera línea se dice lo que piensa el compilador, si se mira Rust', () => {
    const tipos = (lenguajes: readonly ['rust'] | readonly ['cpp']) =>
      motor.reducir(motor.iniciar(configurar(lenguajes, 'a* -a')), AVANZAR).sucesos.map(({ tipo }) => tipo);
    expect(tipos(['rust'])).toEqual(['compila', 'ejecuta']);
    expect(tipos(['cpp'])).toEqual(['ejecuta']);
  });

  it('si falta una llave, se escribe al llegar al final', () => {
    const configuracion = configurar(['cpp', 'java'], '{ a* { b*');
    const estado = ejecutar(configuracion);
    expect(estado.programa).toEqual(leer('{ a* { b* } }'));
    expect(enMemoria(estado, 'cpp')).toEqual([]);
    expect(de(estado, 'java').marcos).toEqual([]);
  });

  it('al acabar se hace balance, junto si dos lenguajes dejan lo mismo', () => {
    let estado = motor.iniciar(configurar(['c', 'java', 'cpp'], 'a*'));
    ({ estado } = motor.reducir(estado, ENTERA));
    expect(motor.reducir(estado, ENTERA).sucesos.filter(({ tipo }) => tipo === 'balance')).toEqual([
      { tipo: 'balance', lenguajes: ['c', 'java'], quedan: ['a'], abiertos: [] },
      { tipo: 'balance', lenguajes: ['cpp'], quedan: [], abiertos: [] },
    ]);
  });

  it('después no hay nada más que hacer', () => {
    const estado = ejecutar(configurar(TODOS, 'a*'));
    expect(motor.siguiente(estado)).toBeNull();
    expect(motor.alternativas?.(estado)).toEqual([]);
    for (const accion of [AVANZAR, ENTERA, PASA, escribir({ tipo: 'abrir' })]) {
      expect(motor.reducir(estado, accion)).toEqual({
        estado,
        sucesos: [{ tipo: 'no-procede', motivo: { tipo: 'programa-terminado' } }],
      });
    }
  });

  it('si solo se mira Rust y no compila, el programa no llega a empezar', () => {
    const estado = motor.iniciar(configurar(['rust'], 'a* -a !a'));
    expect(estado.terminado).toBe(true);
    expect(motor.siguiente(estado)).toBeNull();
  });
});

describe('el recolector de Java', () => {
  const configuracion = configurar(['java', 'cpp'], 'a* -a b* -b c*', { recolecciones: 1 });

  it('puede pasar entre dos líneas cuando hay basura, tantas veces como se diga', () => {
    expect(motor.alternativas?.(ejecutar(configuracion, 1))).toEqual([AVANZAR]);
    const conBasura = ejecutar(configuracion, 2);
    expect(motor.alternativas?.(conBasura)).toEqual([AVANZAR, PASA]);
    const { estado } = motor.reducir(conBasura, PASA);
    expect(enMemoria(estado, 'java')).toEqual([]);
    expect(estado.espontaneas).toBe(1);
    const otraVez = motor.reducir(motor.reducir(estado, ENTERA).estado, ENTERA).estado;
    expect(motor.alternativas?.(otraVez)).toEqual([AVANZAR]);
    expect(enMemoria(motor.reducir(otraVez, PASA).estado, 'java')).toEqual([]);
  });

  it('si no se dice cuántas, no pasa por su cuenta', () => {
    const { recolecciones: _, ...sin } = configuracion;
    expect(motor.alternativas?.(ejecutar(sin, 2))).toEqual([AVANZAR]);
  });

  it('sin Java no hay quien pase', () => {
    const estado = ejecutar(configurar(['python'], 'a* -a'), 2);
    expect(motor.reducir(estado, PASA)).toEqual({
      estado,
      sucesos: [{ tipo: 'no-procede', motivo: { tipo: 'sin-recolector-propio' } }],
    });
  });

  it('recorre lo vivo y no la basura; el de Python pasa por todo', () => {
    const estado = ejecutar(configurar(['java', 'python'], 'v* a* b* a.izq=b b.izq=a -a -b gc'), 8);
    expect(de(estado, 'java').trabajo).toEqual({
      pedidas: 3,
      liberadas: 0,
      cambiosDeContador: 0,
      recorridos: 1,
    });
    expect(de(estado, 'python').trabajo).toEqual({
      pedidas: 3,
      liberadas: 2,
      cambiosDeContador: 4,
      recorridos: 3,
    });
  });
});

describe('en qué momento pasa el recolector', () => {
  /** Todas las historias de una escena: detrás de qué línea pasa el recolector, o `null`, y cómo queda Java. */
  const historias = (id: string) => {
    const escena = escenas.find((una) => una.id === id);
    if (escena === undefined) throw new Error(`No hay ninguna escena «${id}»`);
    const seguir = (
      estado: Estado,
      pasa: number | null,
    ): readonly { readonly pasa: number | null; readonly estado: Estado }[] => {
      if (estado.terminado) return [{ pasa, estado }];
      const { estado: despues } = motor.reducir(estado, ENTERA);
      const siguen = seguir(despues, pasa);
      if (pasa !== null) return siguen;
      return [...seguir(motor.reducir(estado, PASA).estado, estado.siguiente), ...siguen];
    };
    return seguir(motor.iniciar(escena.configuracion), null);
  };

  it('en `raices-y-alcanzables` se lleva a `b` y a `c` si pasa detrás de la línea 9, y solo entonces', () => {
    for (const { pasa, estado } of historias('raices-y-alcanzables')) {
      const quedan = enMemoria(estado, 'java');
      expect([pasa, quedan.includes('b'), quedan.includes('c')]).toEqual(
        pasa !== null && pasa >= 9 ? [pasa, false, false] : [pasa, true, true],
      );
    }
  });

  it('en `recurso-sin-cerrar` hay un solo momento en que llega a tiempo: entre la tercera línea y la cuarta', () => {
    const aTiempo = historias('recurso-sin-cerrar').filter(({ estado }) => de(estado, 'java').fallo === null);
    expect(aTiempo.map(({ pasa }) => pasa)).toEqual([3]);
  });
});

describe('lo que escribe el lector', () => {
  const motivoDe = (estado: Estado, instruccion: Instruccion) => {
    const [suceso] = motor.reducir(estado, escribir(instruccion)).sucesos;
    return suceso?.tipo === 'no-procede' ? suceso.motivo : null;
  };
  const una = (escrita: string): Instruccion => leer(escrita)[0] ?? { tipo: 'abrir' };

  it('se mete en el punto en el que está el programa, y se ejecuta', () => {
    const estado = ejecutar(configurar(TODOS, 'a* !a'), 1);
    const { estado: despues } = motor.reducir(estado, escribir(una('b=a')));
    expect(despues.programa).toEqual(leer('a* b=a !a'));
    expect(despues.siguiente).toBe(2);
    expect(de(despues, 'cpp').objetos[0]?.cuentas?.fuertes).toBe(2);
  });

  it('si estropea el programa de Rust, deja de existir; si lo arregla, llega de un tirón hasta aquí', () => {
    const estado = ejecutar(configurar(['rust', 'cpp'], 'a* !a'), 1);
    const roto = motor.reducir(estado, escribir(una('-a')));
    expect(roto.sucesos[0]).toEqual({
      tipo: 'compila',
      errores: [{ codigo: 'E0382', instruccion: 2, variable: 'a' }],
    });
    expect(de(roto.estado, 'rust').objetos).toEqual([]);
    const arreglado = motor.reducir(motor.reducir(roto.estado, AVANZAR).estado, escribir(una('a*b')));
    expect(arreglado.sucesos[0]).toEqual({ tipo: 'compila', errores: [] });
    expect(de(arreglado.estado, 'rust')).toEqual(
      de(arreglado.estado, 'cpp').fallo === null
        ? { ...de(arreglado.estado, 'cpp'), lenguaje: 'rust' }
        : null,
    );
  });

  it('no puede escribir con una línea a medias', () => {
    let estado = motor.iniciar(configurar(['cpp'], '{ a* } b*'));
    for (let paso = 0; paso < 3; paso += 1) ({ estado } = motor.reducir(estado, AVANZAR));
    expect(motivoDe(estado, una('c*'))).toEqual({ tipo: 'instruccion-a-medias' });
  });

  it.each([
    ['!z', { tipo: 'variable-desconocida', variable: 'z' }],
    ['b=z', { tipo: 'variable-desconocida', variable: 'z' }],
    ['z.izq=a', { tipo: 'variable-desconocida', variable: 'z' }],
    ['!a.sig', { tipo: 'campo-desconocido', campo: 'sig' }],
    ['a=a', { tipo: 'a-si-mismo', variable: 'a' }],
    ['a*a', { tipo: 'nombre-ocupado', nombre: 'a' }],
    ['a^c', { tipo: 'otro-vinculo', hacia: { variable: 'a' }, tiene: 'compartido', llega: 'unico' }],
    [
      'a.izq<-u',
      { tipo: 'otro-vinculo', hacia: { variable: 'a', campo: 'izq' }, tiene: 'compartido', llega: 'unico' },
    ],
    ['r=a', { tipo: 'otro-vinculo', hacia: { variable: 'r' }, tiene: 'prestado', llega: 'compartido' }],
    ['b=u', { tipo: 'no-se-puede', paso: 'compartir', variable: 'u', vinculo: 'unico' }],
    ['b~u', { tipo: 'no-se-puede', paso: 'observar', variable: 'u', vinculo: 'unico' }],
    ['b<-w', { tipo: 'no-se-puede', paso: 'mover', variable: 'w', vinculo: 'debil' }],
    ['b&w', { tipo: 'no-se-puede', paso: 'prestar', variable: 'w', vinculo: 'debil' }],
    ['a.izq&a', { tipo: 'no-se-guarda-prestado' }],
    ['!w.izq', { tipo: 'hay-que-comprobar', variable: 'w' }],
    ['-r', { tipo: 'nada-que-soltar', variable: 'r' }],
    ['}', { tipo: 'nada-que-cerrar' }],
    ['while*', { tipo: 'nombre-raro', nombre: 'while' }],
    ['b*9x', { tipo: 'nombre-raro', nombre: '9x' }],
    ['nueveletr=a', { tipo: 'nombre-raro', nombre: 'nueveletr' }],
    ['q*fin', { tipo: 'nombre-ocupado', nombre: 'fin' }],
    ['z*', { tipo: 'estropea-lo-que-sigue', numero: 5 }],
  ] as const)('no puede escribir «%s»', (escrita, motivo) => {
    // Lo que sigue crea `fin` y declara `z` como dueño único.
    const estado = ejecutar(configurar(['cpp'], 'a* u^ w~a r&a z^fin'), 4);
    const esperado =
      motivo.tipo === 'nombre-ocupado' && motivo.nombre === 'fin'
        ? { tipo: 'estropea-lo-que-sigue', numero: 5 }
        : motivo;
    expect(motivoDe(estado, una(escrita))).toEqual(esperado);
  });

  it.each([0, -1, 65, 2.5, Number.NaN])('un objeto no puede medir %d', (tamano) => {
    const estado = motor.iniciar(configurar(['cpp'], 'a*'));
    const instruccion: Instruccion = { tipo: 'crear', variable: 'b', objeto: 'b', vinculo: 'unico', tamano };
    expect(motivoDe(estado, instruccion)).toEqual({ tipo: 'tamano-imposible', tamano });
  });
});
