import { describe, expect, it } from 'vitest';
import { origenDePieza } from '#aplicacion/laboratorio/examen.ts';
import { alargar, empezar } from '#aplicacion/laboratorio/pista.ts';
import { mesaDelOrden } from './instrumento.ts';
import { nodoDe, sumasDe } from './lectura.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Manera } from './motor.ts';

const SIETE = '99,6; 61,5; 100; 0,3; 0,45; 0,45; 0,4';
const BASE: Configuracion = { numeros: SIETE, manera: 'adelante', cifras: 3 };
const AVANZAR: Accion = { tipo: 'avanzar' };

function hacer(configuracion: Partial<Configuracion>, ...acciones: readonly Accion[]): Estado {
  return acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar({ ...BASE, ...configuracion }),
  );
}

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

const historia = (configuracion: Partial<Configuracion>) =>
  seguir(motor.iniciar({ ...BASE, ...configuracion }));

const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;
const cifra = (estado: Estado, id: string, nombre: string): string | undefined =>
  motor.examinar(estado, id)?.cifras?.find((una) => una.nombre === nombre)?.valor;
const contado = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

describe('la misma lista en cuatro órdenes', () => {
  it.each<[Manera, string]>([
    ['adelante', '261'],
    ['atras', '264'],
    ['pequenos-primero', '263'],
    ['parejas', '262'],
  ])('sumando con la manera %s sale %s', (manera, esperado) => {
    const { estado } = historia({ manera });
    expect(valor(estado, 'suma-6')).toBe(esperado);
    expect(cifra(estado, 'balance', 'Suma exacta')).toBe('262,7');
  });

  it('cuenta cada suma con su redondeo y, al final, el error y la cota', () => {
    expect(historia({ numeros: '4,17; 8,26; 0,385; 9,94' }).textos).toEqual([
      '4,17 + 8,26 = 12,43, que con tres cifras se guarda como 12,4.',
      '12,4 + 0,385 = 12,785, que con tres cifras se guarda como 12,8.',
      '12,8 + 9,94 = 22,74, que con tres cifras se guarda como 22,7.',
      'La suma exacta es 22,755 y el error, 0,055. La cota lo dejaba llegar hasta 0,347.',
    ]);
  });

  it('dice cuándo una suma no ha tenido que redondear', () => {
    expect(historia({ numeros: '1; 2' }).textos).toEqual([
      '1 + 2 = 3, que cabe entero.',
      'La suma exacta es 3 y no hay ningún error. La cota lo dejaba llegar hasta 0,0151.',
    ]);
  });

  it('un número negativo lleva paréntesis si va detrás del signo de sumar', () => {
    expect(historia({ numeros: '1000; −1000' }).textos[0]).toBe('1000 + (−1000) = 0, que cabe entero.');
  });
});

describe('el árbol', () => {
  it('en fila, el primero pasa por todas las sumas y el último, por una', () => {
    const { estado } = historia({ numeros: '1; 2; 3; 4; 5; 6; 7; 8' });
    expect(motor.examinar(estado, 'numero-1')?.explicacion).toContain('Ha pasado por 7 sumas,');
    expect(motor.examinar(estado, 'numero-8')?.explicacion).toContain('Ha pasado por una suma,');
  });

  it('por parejas, ocho números pasan por tres sumas', () => {
    const { estado } = historia({ numeros: '1; 2; 3; 4; 5; 6; 7; 8', manera: 'parejas' });
    for (let cual = 1; cual <= 8; cual += 1) expect(sumasDe(estado, `numero-${String(cual)}`)).toBe(3);
  });

  it('por parejas y con una lista impar, el que sobra espera a la ronda siguiente', () => {
    const { estado } = historia({ numeros: '1; 2; 3; 4; 5', manera: 'parejas' });
    expect(nodoDe(estado, 'suma-1')?.hijos).toEqual(['numero-1', 'numero-2']);
    expect(nodoDe(estado, 'suma-2')?.hijos).toEqual(['numero-3', 'numero-4']);
    expect(nodoDe(estado, 'suma-3')?.hijos).toEqual(['suma-1', 'suma-2']);
    expect(nodoDe(estado, 'suma-4')?.hijos).toEqual(['suma-3', 'numero-5']);
  });

  it('empezando por los pequeños, junta los dos menores y va añadiendo el que toca', () => {
    const { estado } = historia({ numeros: '30; 2; −1; 40', manera: 'pequenos-primero' });
    expect(nodoDe(estado, 'suma-1')?.hijos).toEqual(['numero-3', 'numero-2']);
    expect(nodoDe(estado, 'suma-2')?.hijos).toEqual(['suma-1', 'numero-1']);
    expect(nodoDe(estado, 'suma-3')?.hijos).toEqual(['suma-2', 'numero-4']);
  });

  it('los números y las sumas están todos al mismo nivel, y el balance llega al final', () => {
    const estado = hacer({ numeros: '1; 2; 3' }, AVANZAR);
    expect(motor.piezas(estado)).toEqual(['numero-1', 'numero-2', 'numero-3', 'suma-1']);
    expect(motor.piezas(seguir(estado).estado).at(-1)).toBe('balance');
  });

  it('cada paso solo cambia la suma que hace', () => {
    const paso = motor.reducir(hacer({ numeros: '1; 2; 3; 4' }, AVANZAR), AVANZAR);
    expect(paso.sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? [])).toEqual(['suma-2']);
  });

  it('la nota de cada suma dice el paso que la hizo, aunque después la use otra', () => {
    const [escenario] = mesaDelOrden.escenarios;
    if (escenario === undefined) throw new Error('Falta la escena');
    const partida = empezar(motor, escenario, { ...BASE, manera: 'parejas' });
    const pista = alargar(motor, partida, escenario.horizonte, 100);
    const sumas = pista.pasos.map((_, indice) => indice + 1);
    expect(sumas).toHaveLength(6);
    expect(
      sumas.map((cual) => origenDePieza(motor, pista, `suma-${String(cual)}`, sumas.length)?.paso),
    ).toEqual(sumas);
  });
});

describe('lo que puede hacer el lector', () => {
  it('juntar dos números cualesquiera', () => {
    const estado = hacer(
      { numeros: '1; 1000; −1000' },
      { tipo: 'juntar', uno: 'numero-2', otro: 'numero-3' },
    );
    expect(estado.raices).toEqual(['numero-1', 'suma-1']);
    expect(valor(seguir(estado).estado, 'suma-2')).toBe('1');
  });

  it('no puede juntar un número consigo mismo ni uno que ya está dentro de una suma', () => {
    const inicio = hacer({ numeros: '1; 2; 3' });
    const mismo: Accion = { tipo: 'juntar', uno: 'numero-1', otro: 'numero-1' };
    expect(contado(inicio, mismo)).toEqual(['Hacen falta dos números distintos para sumar.']);
    const sumado = hacer({ numeros: '1; 2; 3' }, AVANZAR);
    const dentro: Accion = { tipo: 'juntar', uno: 'numero-1', otro: 'numero-3' };
    expect(contado(sumado, dentro)).toEqual([
      'Solo se pueden juntar números que todavía estén sueltos. Los demás ya están dentro de una suma.',
    ]);
    expect(motor.reducir(sumado, dentro).estado).toBe(sumado);
  });

  it('cambiar de orden deja la lista y vuelve a empezar', () => {
    const estado = hacer({}, AVANZAR, AVANZAR, { tipo: 'manera', cual: 'atras' });
    expect(motor.piezas(estado)).toHaveLength(7);
    expect(valor(seguir(estado).estado, 'suma-6')).toBe('264');
  });

  it('escribir otra lista', () => {
    const estado = hacer({}, { tipo: 'escribir', texto: '1; 1000; −1000; 0; 0' });
    expect(valor(seguir(estado).estado, 'suma-4')).toBe('0');
    const delReves = hacer({ manera: 'atras' }, { tipo: 'escribir', texto: '1; 1000; −1000; 0; 0' });
    expect(valor(seguir(delReves).estado, 'suma-4')).toBe('1');
  });

  it.each([
    [
      '1; dos; 3',
      'No se puede leer «dos» como un número. Separa los números con punto y coma, como en 1; 0,5; −3.',
    ],
    ['7', 'Escribe entre 2 y 16 números, separados con punto y coma.'],
    [
      Array.from({ length: 17 }, () => '1').join(';'),
      'Escribe entre 2 y 16 números, separados con punto y coma.',
    ],
  ])('con «%s» explica qué falta y deja la lista como estaba', (texto, explicacion) => {
    const inicio = hacer({});
    expect(contado(inicio, { tipo: 'escribir', texto })).toEqual([explicacion]);
    expect(motor.reducir(inicio, { tipo: 'escribir', texto }).estado).toBe(inicio);
  });

  it('con otra precisión, los números escritos se vuelven a guardar', () => {
    const estado = hacer({ numeros: '1,2345; 2' }, { tipo: 'cifras', cuantas: 4 });
    expect(valor(estado, 'numero-1')).toBe('1,234');
    expect(cifra(estado, 'numero-1', 'Escrito')).toBe('1,2345');
    expect(cifra(estado, 'numero-2', 'Escrito')).toBeUndefined();
    expect(contado(estado, { tipo: 'cifras', cuantas: 9 })).toEqual([
      'La máquina puede guardar entre 2 y 7 cifras.',
    ]);
  });

  it('cuando ya solo queda un número no hay nada que sumar', () => {
    const { estado } = historia({ numeros: '1; 2' });
    expect(contado(estado, AVANZAR)).toEqual([
      'Ya está todo sumado. Prueba con otro orden o con otra lista.',
    ]);
  });

  it('una configuración que no se puede leer deja la mesa vacía', () => {
    const estado = hacer({ numeros: 'patata' });
    expect(motor.piezas(estado)).toEqual([]);
    expect(motor.siguiente(estado)).toBeNull();
    expect(contado(estado, AVANZAR)).toEqual(['No hay ningún número. Escribe una lista para empezar.']);
  });
});

describe('cómo se describe cada acción', () => {
  it.each<[Accion, string]>([
    [AVANZAR, 'Sumar 99,6 y 61,5'],
    [{ tipo: 'juntar', uno: 'numero-4', otro: 'numero-7' }, 'Sumar 0,3 y 0,4'],
    [{ tipo: 'juntar', uno: 'numero-4', otro: 'nadie' }, 'Sumar dos números'],
    [{ tipo: 'manera', cual: 'parejas' }, 'Volver a empezar, por parejas'],
    [{ tipo: 'cifras', cuantas: 5 }, 'Volver a empezar con 5 cifras'],
    [{ tipo: 'escribir', texto: '1; 2' }, 'Sumar otra lista'],
  ])('%o', (accion, esperado) => {
    expect(motor.describir(accion, hacer({}))).toBe(esperado);
  });

  it('avanzar sin nada pendiente', () => {
    expect(motor.describir(AVANZAR, historia({}).estado)).toBe('Seguir');
  });
});

describe('cómo se escriben los números largos', () => {
  it('la cota se redondea hacia arriba, porque cortada dejaría de ser un tope', () => {
    const { estado } = historia({ numeros: '1; 2' });
    expect(cifra(estado, 'balance', 'Cota')).toBe('0,0151');
    expect(cifra(historia({ numeros: '100; 99' }).estado, 'balance', 'Cota')).toBe('1');
  });

  it('detrás de unos puntos suspensivos no va otro punto', () => {
    const { textos } = historia({ numeros: '123456; 0,00000123' });
    expect(textos.at(-1)).toMatch(/el error, 0,00000123\. La cota/u);
    const largo = historia({ numeros: '100000000; 0,0000012345678' });
    expect(largo.textos.join(' ')).not.toContain('….');
  });

  it('una suma que da cero no tiene condicionamiento', () => {
    expect(cifra(historia({ numeros: '1; −1' }).estado, 'balance', 'Condicionamiento')).toBeUndefined();
    expect(cifra(historia({ numeros: '52,7; −52,4; 0,136' }).estado, 'balance', 'Condicionamiento')).toBe(
      '241',
    );
  });
});

describe('las piezas que no existen', () => {
  it.each(['numero-0', 'numero-8', 'suma-1', 'balance', 'nada', 'numero-01'])('%s', (id) => {
    expect(motor.examinar(hacer({}), id)).toBeNull();
  });
});

describe('las escenas', () => {
  it.each(mesaDelOrden.escenarios.filter(({ prediccion }) => prediccion !== undefined))(
    'la respuesta de $id está entre las opciones',
    ({ prediccion, configuracion, comparar }) => {
      const primero = { estado: historia(configuracion).estado, terminada: true };
      const segundo = { estado: historia(comparar?.configuracion ?? configuracion).estado, terminada: true };
      if (prediccion === undefined) throw new Error('Ya se han quitado las que no preguntan');
      const [cual, texto] =
        prediccion.segun === 'las-dos-historias'
          ? [prediccion.correcta([primero, segundo]), prediccion.explicacion([primero, segundo])]
          : [prediccion.correcta([primero]), prediccion.explicacion([primero])];
      expect(prediccion.opciones[cual]).toBeDefined();
      expect(texto).not.toMatch(/undefined|null/u);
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
  const { estado } = historia({ numeros: '4,17; 8,26; 0,3851' });

  it('un número de la lista', () => {
    expect(leer(estado, 'numero-3')).toEqual({
      nombre: 'El número 3 de la lista',
      valor: '0,385',
      explicacion:
        'Uno de los sumandos. Al escribirlo con 3 cifras ya ha perdido algo. Ha pasado por una suma, y en cada una se redondea lo que queda de él.',
      cifras: ['Escrito: 0,3851'],
      relaciones: [],
    });
    expect(leer(estado, 'numero-1')).toMatchObject({
      explicacion:
        'Uno de los sumandos. Ha pasado por 2 sumas, y en cada una se redondea lo que queda de él.',
      cifras: [],
    });
    expect(leer(hacer({ numeros: '1; 2' }), 'numero-1')?.explicacion).toBe(
      'Uno de los sumandos. Todavía no ha entrado en ninguna suma.',
    );
  });

  it('una suma que ha redondeado y otra que no', () => {
    expect(leer(estado, 'suma-1')).toEqual({
      nombre: 'La suma 1',
      valor: '12,4',
      explicacion:
        'Esta suma no cabía y se ha redondeado. Lo perdido no vuelve, aunque después se siga sumando bien.',
      cifras: [
        'Junta: 4,17 y 8,26',
        'Antes de redondear: 12,43',
        'Error de este redondeo: 0,03',
        'Error que lleva acumulado: 0,03',
        'Cota hasta aquí: 0,0625',
      ],
      relaciones: [],
    });
    expect(motor.examinar(estado, 'suma-1')).toMatchObject({ padre: null, termino: 'redondeo' });
    expect(leer(historia({ numeros: '1; 2' }).estado, 'suma-1')?.explicacion).toBe(
      'Esta suma ha cabido entera. El error que lleve viene de los números que ha juntado.',
    );
  });

  it('el balance del final', () => {
    expect(leer(estado, 'balance')).toEqual({
      nombre: 'Lo calculado frente a lo exacto',
      valor: 'un error de 0,015',
      explicacion:
        'La suma exacta no depende del orden. La cota, sí, porque lleva las sumas por las que pasa el número que está más hondo en el árbol.',
      cifras: ['Suma exacta: 12,815', 'Sumas del más hondo: 2', 'Cota: 0,13', 'Condicionamiento: 1'],
      relaciones: ['describe suma-2: Dice cuánto se ha equivocado el resultado final.'],
    });
    expect(motor.examinar(estado, 'balance')?.termino).toBe('cota-de-error');
    expect(valor(historia({ numeros: '1; 2' }).estado, 'balance')).toBe('sin error');
  });

  it('el final señala la última suma y el balance', () => {
    const paso = motor.reducir(hacer({ numeros: '1; 2' }), AVANZAR);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso).piezas)).toEqual([['suma-1'], ['balance']]);
    expect(motor.narrar({ tipo: 'no-procede', texto: 'Nada.', piezas: [] })).toEqual({ texto: 'Nada.' });
  });
});

describe('lo que se cuenta al volver a empezar', () => {
  it.each<[Accion, string]>([
    [{ tipo: 'manera', cual: 'adelante' }, 'Se vuelve a empezar, del primero al último.'],
    [{ tipo: 'manera', cual: 'atras' }, 'Se vuelve a empezar, del último al primero.'],
    [{ tipo: 'manera', cual: 'pequenos-primero' }, 'Se vuelve a empezar, empezando por los pequeños.'],
    [{ tipo: 'manera', cual: 'parejas' }, 'Se vuelve a empezar, por parejas.'],
    [{ tipo: 'cifras', cuantas: 7 }, 'Ahora la máquina guarda siete cifras.'],
    [
      { tipo: 'cifras', cuantas: 2 },
      'Ahora la máquina guarda dos cifras. Lo que no cabía en dos cifras se ha redondeado antes de empezar.',
    ],
    [{ tipo: 'escribir', texto: '1; 2; 3' }, 'Hay 3 números nuevos para sumar.'],
  ])('%o', (accion, esperado) => {
    expect(contado(hacer({}), accion)).toEqual([esperado]);
  });

  it.each([1, 8, 2.5])('con %s cifras no se puede', (cuantas) => {
    const inicio = hacer({});
    expect(motor.reducir(inicio, { tipo: 'cifras', cuantas }).estado).toBe(inicio);
    expect(hacer({ cifras: cuantas }).cifras).toBe(3);
  });

  it.each([2, 7])('con %s cifras, sí', (cifras) => {
    expect(hacer({ cifras }).cifras).toBe(cifras);
  });
});

describe('los invariantes notan un estado roto', () => {
  const [enLaCota, unSoloSitio, sumaExacta] = motor.invariantes;
  const { estado } = historia({ numeros: '4,17; 8,26; 0,385' });
  const conUltimo = (cambios: Partial<Estado['nodos'][number]>): Estado => ({
    ...estado,
    nodos: estado.nodos.map((nodo) => (nodo.id === 'suma-2' ? { ...nodo, ...cambios } : nodo)),
  });

  it('un resultado fuera de la cota', () => {
    expect(enLaCota?.seCumple(estado)).toBe(true);
    expect(enLaCota?.seCumple(conUltimo({ valor: '15/1' }))).toBe(false);
  });

  it('un número que está dos veces o en ningún sitio', () => {
    expect(unSoloSitio?.seCumple(estado)).toBe(true);
    expect(unSoloSitio?.seCumple({ ...estado, raices: ['suma-2', 'numero-1'] })).toBe(false);
    expect(unSoloSitio?.seCumple({ ...estado, raices: ['numero-1'] })).toBe(false);
    expect(unSoloSitio?.seCumple({ ...estado, raices: [] })).toBe(false);
  });

  it('todas las sumas hechas cuadran', () => {
    expect(sumaExacta?.seCumple(estado)).toBe(true);
    expect(sumaExacta?.seCumple(conUltimo({ hijos: ['suma-1', 'suma-1'] }))).toBe(true);
  });
});
