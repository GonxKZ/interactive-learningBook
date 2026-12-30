/**
 * Lo que se lee en el dibujo, palabra por palabra y siguiendo cada cordel hasta donde acaba, contra lo que leen en la
 * memoria de CPython los programas de `pyobject/situaciones`.
 */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-cabecera-pyobject/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-cabecera-pyobject/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-cabecera-pyobject/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-cabecera-pyobject/relatos.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { conPasoAdelante } from '#dominio/libro/encuadre.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { altoDeLetra, esquinasDelLetrero, LEGIBLE, letrerosDe } from '#dominio/libro/legible.ts';
import { miradaDe } from '#dominio/libro/llamadas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { leerMontaje } from '#dominio/montaje/contrato.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import medido from '../../ejemplos/pyobject/situaciones/resultados.json';
import { ANCHOS } from './anchos.ts';

const el = (id: string, estado: Estado): Solido => {
  const solido = montaje(estado).solidos.find((uno) => uno.id === id);
  if (solido === undefined) throw new RangeError(`No hay ningún «${id}»`);
  return solido;
};
const loQuePone = (id: string, estado: Estado): string =>
  (el(id, estado).impresos ?? []).map(({ texto }) => texto).join(' ');

/** Todo aquello a lo que puede llevar un cordel. */
const DESTINOS = [
  ...['contador', 'cuantos', 'contador-de-la-clase', 'otra-contador', 'contador-del-cinco'],
  ...['debil', 'dicc', 'vecino-a', 'vecino-b', 'tres', 'leido', 'medio', 'otro-numero', 'tercero', 'cuarto'],
];
/** Lo que hay debajo de la punta de un cordel, si está tendido. */
const llegaA = (cordel: string, estado: Estado): string | undefined => {
  const punta = el(`${cordel}/punta`, estado);
  if (punta.forma !== 'esfera') throw new TypeError(`«${cordel}» no acaba en una punta`);
  if (punta.mide[0] < 0.01) return undefined;
  const [x, y, z] = [punta.en[0], punta.en[1] + punta.mide[1] / 2, punta.en[2]];
  return DESTINOS.find((id) => {
    const suyo = el(id, estado);
    if (suyo.forma !== 'caja') return false;
    const [ancho, alto, fondo] = suyo.mide;
    const encima = Math.abs(x - suyo.en[0]) <= ancho / 2 && Math.abs(z - suyo.en[2]) <= fondo / 2;
    return encima && Math.abs(y - suyo.en[1] - alto) < 0.05;
  });
};
/** Lo que está escrito al otro lado de un cordel. */
const alOtroLado = (cordel: string, estado: Estado): string => {
  const destino = llegaA(cordel, estado);
  return destino === undefined ? '' : loQuePone(destino, estado);
};

/** Las líneas que escribe una función de los programas, sin la que lleva su nombre. */
const lineas = (paso: string, funcion: string): readonly string[] => {
  const salida = medido.pasos.find(({ id }) => id === paso)?.salida ?? '';
  const suyas = salida.split(/^\[/mu).find((trozo) => trozo.startsWith(`${funcion}]\n`));
  if (suyas === undefined) throw new RangeError(`«${paso}» no escribe «${funcion}»`);
  return suyas.trimEnd().split('\n').slice(1);
};
/** Lo que sigue a `empieza` en una de ellas. */
const tras = (paso: string, funcion: string, empieza: string): string => {
  const suya = lineas(paso, funcion).find((una) => una.startsWith(empieza));
  if (suya === undefined) throw new RangeError(`En «${funcion}» no hay nada que empiece por «${empieza}»`);
  return suya.slice(empieza.length).trim();
};

const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** Cuánto vale un número escrito como en el dibujo: `257`, `2³²−1` o `3·2³⁰`. */
const cuantoVale = (texto: string): number => {
  const [, veces = '1', base = '', exponente = '', menos = '0'] =
    /^(?:(\d+)·)?(−?\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]*)(?:−(\d+))?$/u.exec(texto) ?? [];
  const elevado = Array.from(exponente, (cifra) => SUPER.indexOf(cifra)).join('');
  return (
    Number(veces) * Number(base.replace('−', '-')) ** (elevado === '' ? 1 : Number(elevado)) - Number(menos)
  );
};

describe('las palabras de la partícula son las que hay en la memoria', () => {
  const campo = (id: string, estado: Estado): string => {
    const nombre = loQuePone(id, estado);
    if (nombre === '0') return '0';
    if (llegaA('yo-cordel', estado) === 'contador' && id === 'valor-libre') return `${nombre} → ella misma`;
    return `${nombre} → ${alOtroLado(id === 'valor-libre' ? 'tercero-cordel' : `${id}-cordel`, estado)}`;
  };
  /** Una palabra que vale cero lo dice, y de una que vale cero no sale ningún cordel. */
  const direccion = (id: string, nombre: string, estado: Estado): string => {
    const llena = llegaA(`${id}-cordel`, estado) !== undefined;
    expect(loQuePone(id, estado).endsWith(' 0')).toBe(!llena);
    return `${nombre} ${llena ? 'sí' : '0'}`;
  };
  const particula = (estado: Estado): string =>
    [
      direccion('debiles', 'débiles', estado),
      direccion('diccionario', '__dict__', estado),
      `contador ${loQuePone('contador', estado)}`,
      `desborde ${loQuePone('desborde', estado)}`,
      `marcas ${loQuePone('marcas', estado)}`,
      `tipo ${llegaA('tipo-cordel', estado) === 'otra-contador' ? 'Otra' : 'Particula'}`,
      loQuePone('cuantos', estado),
      ...['valor-v', 'valor-x', 'valor-libre'].map((id) => campo(id, estado)),
      loQuePone('orden', estado),
    ].join(' | ');

  it.each([
    ['una-referencia-mas', 0, 'otro_nombre', 'un nombre'],
    ['una-referencia-mas', 1, 'otro_nombre', 'q = p'],
    ['una-referencia-mas', 2, 'otro_nombre', 'del q'],
    ['una-referencia-debil', 0, 'referencia_debil', 'weakref.ref(p)'],
    ['pedir-el-diccionario', 0, 'diccionario', 'p.__dict__'],
    ['pedir-el-diccionario', 1, 'diccionario', 'cambia x en él'],
    ['cambiar-un-campo', 1, 'cambiar_un_campo', 'p.x = 1.5'],
    ['borrar-un-campo', 0, 'cambiar_un_campo', 'del p.x'],
    ['borrar-un-campo', 1, 'cambiar_un_campo', 'p.x = 2.5'],
    ['un-campo-mas', 1, 'mas_campos', 'p.masa = 1'],
    ['el-cuarto-campo', 0, 'mas_campos', 'p.masa = 1'],
    ['el-cuarto-campo', 1, 'mas_campos', 'p.carga = 2'],
    ['dos-terceros-campos', 0, 'dos_terceros_campos', 'otra.color = …'],
    ['dos-terceros-campos', 1, 'dos_terceros_campos', 'p.masa = 1'],
    ['un-circulo', 0, 'ella_misma', 'p.yo = p'],
    ['un-circulo', 1, 'ella_misma', 'del p'],
    ['llamar-a-la-particula', 1, 'con_una_funcion', 'p.__call__ = f'],
    ['un-texto-en-v', 1, 'leido_de_un_archivo', "p.v = '3'"],
    ['otra-clase', 2, 'de_otra_clase', 'p.__class__ = …'],
  ] as const)('%s, paso %i', (caso, paso, funcion, empieza) => {
    expect(particula(estadoDelPaso(caso, paso))).toBe(tras('particula', funcion, empieza));
  });

  it('el diccionario que se queda con los campos llega a los mismos objetos', () => {
    const suyos = (estado: Estado): readonly string[] =>
      ['x', 'v', 'tercero', 'cuarto'].flatMap((cual) => {
        const valor = alOtroLado(`dicc-${cual}`, estado);
        return valor === '' ? [] : [valor];
      });
    const valores = (texto: string): readonly string[] =>
      [...texto.matchAll(/: ([\d.]+)/gu)].map(([, valor = '']) => valor);
    expect(suyos(estadoDelPaso('el-cuarto-campo', 1))).toEqual(
      valores(tras('particula', 'mas_campos', "{'x'").split('}')[0] ?? ''),
    );
    expect(suyos(estadoDelPaso('otra-clase', 2))).toEqual(
      valores(tras('particula', 'de_otra_clase', 'sus campos')),
    );
  });

  it('y el que los comparte lleva a los de la partícula', () => {
    expect(llegaA('dicc-tronco', estadoDelPaso('pedir-el-diccionario', 0))).toBe('cuantos');
    expect(lineas('particula', 'diccionario')).toContain('usa los valores de la partícula: True');
  });

  it('los nombres que apunta la clase, en su orden', () => {
    const apuntados = (caso: string, paso: number): string => {
      const estado = estadoDelPaso(caso, paso);
      const suyos = [0, 1, 2]
        .map((i) => loQuePone(`nombre-${String(i)}`, estado))
        .filter((uno) => uno !== '');
      return `la clase conoce  [${suyos.map((uno) => `'${uno}'`).join(', ')}]`;
    };
    const conoce = (funcion: string): readonly string[] =>
      lineas('particula', funcion).filter((una) => una.startsWith('la clase conoce'));
    expect([apuntados('cambiar-un-campo', 0), apuntados('un-campo-mas', 0)]).toEqual(conoce('mas_campos'));
    expect([0, 1].map((paso) => apuntados('dos-terceros-campos', paso))).toEqual(
      conoce('dos_terceros_campos'),
    );
  });
});

describe('lo que pasa alrededor de la partícula', () => {
  it('con su nombre, el del intérprete o el de la lista, el contador es el que se mide', () => {
    const medidos = lineas('vida', 'contador_lleno').map((una) => Number(/: +(\d+)/u.exec(una)?.[1] ?? NaN));
    expect(
      [0, 1, 2, 3].map((paso) => cuantoVale(loQuePone('contador', estadoDelPaso('el-contador-lleno', paso)))),
    ).toEqual(medidos);
    expect(loQuePone('contador', estadoDelPaso('guardarse-al-morir', 1))).toBe(
      /^contador (\d+)/u.exec(tras('vida', 'guardarse_al_morir', 'del p, '))?.[1],
    );
  });

  it('está entre dos vecinos, y al salir ella se unen', () => {
    const [dentro, fuera] = [0, 1].map((paso) => estadoDelPaso('salir-de-la-lista', paso));
    if (dentro === undefined || fuera === undefined) throw new RangeError('Faltan pasos');
    expect(lineas('vida', 'salir_de_la_lista')).toEqual([
      'detrás de a va p: True · delante de b, p: True',
      'detrás de a va b: True · delante de b, a: True',
    ]);
    expect([llegaA('siguiente-cordel', dentro), llegaA('anterior-cordel', dentro)]).toEqual([
      'vecino-b',
      'vecino-a',
    ]);
    expect(llegaA('vecinos-cordel', dentro)).toBeUndefined();
    expect([llegaA('siguiente-cordel', fuera), llegaA('anterior-cordel', fuera)]).toEqual([
      undefined,
      undefined,
    ]);
    expect(llegaA('vecinos-cordel', fuera)).toBe('vecino-b');
    expect([loQuePone('siguiente', fuera), loQuePone('anterior', fuera)]).toEqual([
      '_gc_next 0',
      '_gc_prev 0',
    ]);
  });

  it('la clase cuenta los nombres y las partículas que la tienen', () => {
    const dibujado = [0, 1, 2].map(
      (paso) => `contador ${loQuePone('contador-de-la-clase', estadoDelPaso('la-clase-sin-nombre', paso))}`,
    );
    const contado = ['p = Particula(), ', 'del Particula, ', 'del p, '].map(
      (empieza) => tras('clase', 'la_clase_sin_nombre', empieza).split(' · ')[0],
    );
    expect(dibujado).toEqual(contado);
  });

  it('al cambiar de clase baja una cuenta y sube la otra', () => {
    const dibujado = [0, 2].map((paso) => {
      const estado = estadoDelPaso('otra-clase', paso);
      return `Particula ${loQuePone('contador-de-la-clase', estado)} · Otra ${loQuePone('otra-contador', estado)}`;
    });
    const contado = lineas('clase', 'otra_clase').map((una) => una.split(' · ').slice(0, 2).join(' · '));
    expect(dibujado).toEqual(contado.slice(0, 2));
  });

  it('hasta que la clase no tiene `__call__`, donde se busca hay un cero', () => {
    const vacia = [0, 1, 2].map(
      (paso) => loQuePone('llamar', estadoDelPaso('llamar-a-la-particula', paso)) === 'tp_call 0',
    );
    expect(vacia).toEqual(lineas('clase', 'llamar').map((una) => una.includes('tp_call 0')));
  });
});

describe('los enteros', () => {
  const cabeceraDe = (estado: Estado): string =>
    [
      `contador ${String(cuantoVale(loQuePone('contador-del-cinco', estado)))}`,
      `desborde ${loQuePone('desborde-del-cinco', estado)}`,
      `marcas ${loQuePone('marcas-del-cinco', estado)}`,
    ].join(' | ');
  const entero = (estado: Estado): string => {
    const digitos = ['digito', 'segundo-digito']
      .map((id) => loQuePone(id, estado))
      .filter((uno) => uno !== '');
    const partida = [0, 1, 2].map((i) => loQuePone(`etiqueta-${String(i)}`, estado)).join('·');
    return [
      String(cuantoVale(loQuePone('vale', estado).replace('vale ', ''))),
      cabeceraDe(estado),
      `${loQuePone('etiqueta', estado)} = ${partida}`,
      `dígitos ${digitos.map((uno) => String(cuantoVale(uno))).join(' ')}`,
      // Dieciséis de cabecera, ocho de etiqueta y cuatro por dígito.
      `${String(16 + 8 + 4 * digitos.length)} bytes`,
    ].join(' | ');
  };

  it('en cada uno se lee lo que tiene en su memoria', () => {
    const dibujados = [
      REPOSO,
      estadoDelPaso('el-signo', 0),
      estadoDelPaso('el-signo', 1),
      estadoDelPaso('un-257', 0),
      estadoDelPaso('dos-elevado-a-treinta', 0),
      estadoDelPaso('dos-elevado-a-treinta', 1),
    ];
    expect(dibujados.map(entero)).toEqual(lineas('enteros', 'varios'));
  });

  it('de un 1 a `True` cambia el tipo, y en la etiqueta falta que venga hecho', () => {
    const sinTamano = (estado: Estado): string => entero(estado).split(' | ').slice(1, -1).join(' | ');
    const [uno, verdadero] = [0, 1].map((paso) => {
      const estado = estadoDelPaso('uno-y-true', paso);
      return `${sinTamano(estado)} | ${loQuePone('tipo-del-cinco', estado)}`;
    });
    expect([`1 | ${uno ?? ''}`, `True | ${verdadero ?? ''}`]).toEqual(
      lineas('enteros', 'el_uno_y_true').slice(0, 2),
    );
  });

  it('un millón de cincos no mueven el contador, y otro nombre sí mueve el de un 257', () => {
    const conMuchos = estadoDelPaso('una-referencia-a-un-cinco', 1);
    expect(tras('enteros', 'un_millon_de_cincos', 'y un millón más: ')).toContain(
      String(cuantoVale(loQuePone('contador-del-cinco', conMuchos))),
    );
    expect(`contador ${loQuePone('contador-del-cinco', estadoDelPaso('un-257', 1))}`).toBe(
      tras('enteros', 'uno_corriente', 'm = n, '),
    );
  });

  it('una extensión que suma sin mirar lo llena, y al destruirlo se repone', () => {
    const dibujado = [0, 1, 2].map((paso) => cabeceraDe(estadoDelPaso('sumar-sin-mirar', paso)));
    const contado = ['tras 2**30 - 1:', 'una más:', 'al destruirlo:'].map(
      (empieza) => tras('enteros', 'sumar_sin_mirar', empieza).split(' · ')[0],
    );
    expect(dibujado).toEqual(contado);
  });
});

describe('la regla', () => {
  /** Lo que marca cada trozo, y lo que suman los de cobre, que son los que cuenta `getsizeof`. */
  const medidas = (caso: string, paso: number): string => {
    const reglas = ['cabecera', 'delante', 'valores', 'relleno'].map((trozo) =>
      el(`regla-${trozo}`, estadoDelPaso(caso, paso)),
    );
    const suma = (cuales: readonly Solido[]): number =>
      cuales.reduce((total, { impresos = [] }) => total + Number(impresos[0]?.texto ?? 0), 0);
    const cuenta = suma(reglas.filter(({ material }) => material === 'cobre'));
    return `${String(suma(reglas))} bytes · getsizeof dice ${String(cuenta)}`;
  };

  it('suma lo que ocupa cada partícula', () => {
    expect(`2 campos · ${medidas('lo-que-mide', 3)}`).toBe(lineas('sueltos', 'por_campos')[2]);
    expect(medidas('con-slots', 1)).toBe(lineas('sueltos', 'con_slots')[0]);
  });
});

it('los mensajes y los números que se citan son los que salen de los programas', () => {
  const contado = Object.values(RELATOS)
    .flatMap(({ apartados }) => apartados.flatMap(({ parrafos }) => parrafos))
    .join('\n');
  const dicho = medido.pasos.map(({ salida }) => salida).join('\n');
  for (const mensaje of [
    "'Particula' object has no attribute 'masa' and no __dict__ for setting new attributes",
    "'Particula' object has no attribute 'x'",
    "'Particula' object is not callable",
    '__class__ assignment only supported for mutable types or ModuleType subclasses',
    "cannot create weak reference to 'int' object",
    'TypeError: can only concatenate str (not "int") to str',
  ]) {
    expect(contado).toContain(mensaje);
    expect(dicho).toContain(mensaje);
  }
  for (const [escrito, impreso] of [
    ['Mide 1720 bytes', 'la clase 1720'],
    ['un diccionario de 272 bytes', '272 bytes · getsizeof(p) dice 48'],
    ['le pone 88 bytes', 'cada diccionario pide 64 bytes · getsizeof dice 88'],
    ['tiene 34 dígitos y ocupa 160 bytes', '34 dígitos | 160 bytes'],
    [
      'Con 31 campos el último se queda sin hueco',
      '31 campos · 30 nombres en la clase · nace con diccionario: sí',
    ],
    ['Con un campo son 80, y con cuatro o con cinco, 112', '1 campos · 80 bytes · getsizeof dice 48'],
    ['ocho millones de bytes en direcciones', 'la lista ocupa 8000056 bytes'],
    ['`p.x` da 7 en lugar de un error', 'del p.x, y p.x da 7'],
    ['`True + True` da 2', 'True + True da 2'],
    ['en estos dos bytes sigue habiendo un 0', '2147483648 · marcas 0'],
  ] as const) {
    expect(contado).toContain(escrito);
    expect(dicho).toContain(impreso);
  }
});

it('en cada paso se enciende la pieza de la que se habla, y solo lo que tiene que ver con ella', () => {
  const dentroDe = (pieza: string): readonly string[] =>
    lamina.piezas.filter(({ padre }) => padre === pieza).flatMap(({ id }) => [id, ...dentroDe(id)]);
  const unidasA = (pieza: string): readonly string[] =>
    lamina.relaciones.flatMap(({ desde, hacia }) =>
      desde === pieza ? [hacia] : hacia === pieza ? [desde] : [],
    );
  for (const { id, pasos } of lamina.recorridos)
    pasos.forEach(({ pieza }, i) => {
      const encendidas = montaje(estadoDelPaso(id, i))
        .solidos.filter(({ luz = 0 }) => luz > 0.5)
        .map((solido) => solido.pieza ?? '');
      const donde = `${id}, paso ${String(i + 1)}`;
      const suyas = [pieza, ...dentroDe(pieza)];
      expect(
        encendidas.some((una) => suyas.includes(una)),
        donde,
      ).toBe(true);
      expect(
        [...new Set(encendidas)].filter((una) => ![...suyas, ...unidasA(pieza)].includes(una)),
        donde,
      ).toEqual([]);
    });
});

it.each(Object.values(ANCHOS).filter(({ tamano }) => tamano === 'ancho'))(
  'con el libro abierto, en un papel de $ancho píxeles, se lee todo sin acercarse a nada',
  ({ ancho, alto }) => {
    const { reposo } = planoDe(lamina, leerMontaje({ montaje, REPOSO, estadoDelPaso }));
    const mirada = miradaDe(camaraDeEstampa(conPasoAdelante(reposo.ancho), ancho, alto));
    const pequenas = letrerosDe(montaje(REPOSO).solidos)
      .map((letrero) => ({ texto: letrero.texto, mide: altoDeLetra(letrero, mirada) }))
      .filter(({ mide }) => mide < LEGIBLE);
    expect(pequenas).toEqual([]);
  },
);

describe('lo que se enciende se ve entero, sin que el borde del papel corte su letra', () => {
  const { casos } = planoDe(lamina, leerMontaje({ montaje, REPOSO, estadoDelPaso }));

  it.each(lamina.recorridos.map(({ id }) => id))('%s', (caso) => {
    const cortados = (casos[caso] ?? []).flatMap(({ pose, poseEstrecha = pose }, paso) =>
      (['ancho', 'estrecho'] as const).flatMap((tamano) => {
        const desde = tamano === 'ancho' ? pose : poseEstrecha;
        if (desde === undefined) throw new RangeError(`El paso ${String(paso + 1)} no tiene cámara`);
        const { ancho, alto } = PAPELES[tamano];
        const { proyector } = miradaDe(camaraDeEstampa(conPasoAdelante(desde), ancho, alto));
        const fuera = (lugar: V3): boolean => {
          const { x, y } = proyector(lugar);
          return x < 0 || y < 0 || x > ancho || y > alto;
        };
        return letrerosDe(montaje(estadoDelPaso(caso, paso)).solidos.filter(({ luz = 0 }) => luz === 1))
          .filter((letrero) => esquinasDelLetrero(letrero).some(fuera))
          .map(({ texto }) => `${tamano}, paso ${String(paso + 1)}: ${texto}`);
      }),
    );
    expect(cortados).toEqual([]);
  });
});
