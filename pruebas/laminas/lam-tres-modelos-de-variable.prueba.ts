/**
 * Lo que se lee en el dibujo siguiendo cada cordel hasta donde acaba, contra lo que escriben los programas de
 * `nombres-en-python/tres-modelos` y `nombres-en-python/cambios`.
 */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-tres-modelos-de-variable/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-tres-modelos-de-variable/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-tres-modelos-de-variable/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-tres-modelos-de-variable/relatos.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { conPasoAdelante } from '#dominio/libro/encuadre.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { esquinasDelLetrero, letrerosDe } from '#dominio/libro/legible.ts';
import { miradaDe } from '#dominio/libro/llamadas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { leerMontaje } from '#dominio/montaje/contrato.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import cambios from '../../ejemplos/nombres-en-python/cambios/resultados.json';
import modelos from '../../ejemplos/nombres-en-python/tres-modelos/resultados.json';

type Lengua = 'c' | 'java' | 'python';

const el = (id: string, estado: Estado): Solido => {
  const solido = montaje(estado).solidos.find((uno) => uno.id === id);
  if (solido === undefined) throw new RangeError(`No hay ningún «${id}»`);
  return solido;
};
const loQuePone = (id: string, estado: Estado): string =>
  (el(id, estado).impresos ?? []).map(({ texto }) => texto).join(' ');
const elNumeroDe = (id: string, estado: Estado): number =>
  Number(/\d+/u.exec(loQuePone(id, estado))?.[0] ?? NaN);

/** Todo aquello a lo que puede llevar un cordel. */
const DESTINOS = [
  ...['p-c-delante', 'objeto-java', 'objeto-java-otra', 'n-java-objeto', 'm-java-objeto'],
  ...['objeto-python', 'objeto-python-otra', 'cero', 'nueve', 'tres', 'cinco', 'seis'],
];
/** Lo que hay justo debajo de la punta de un cordel. */
const llegaA = (cordel: string, estado: Estado): string | undefined => {
  const hilo = el(`${cordel}-cordel`, estado);
  if (hilo.forma !== 'hilo') throw new TypeError(`«${cordel}» no tiene cordel`);
  const [x, y, z] = hilo.hasta;
  return DESTINOS.find((id) => {
    const suyo = el(id, estado);
    if (suyo.forma !== 'caja') return false;
    const [ancho, alto, fondo] = suyo.mide;
    const encima = Math.abs(x - suyo.en[0]) <= ancho / 2 && Math.abs(z - suyo.en[2]) <= fondo / 2;
    return encima && Math.abs(y - suyo.en[1] - alto) < 0.05;
  });
};

/** Lo que vale `p.x` o `q.x`, y lo que valen `n` o `m`, yendo por donde va el dibujo. */
const equisDe = (cual: 'p' | 'q', lengua: Lengua, estado: Estado): number => {
  if (lengua === 'c')
    return elNumeroDe(
      cual === 'q' && llegaA('q-c', estado) === 'p-c-delante' ? 'p-c-0' : `${cual}-c-0`,
      estado,
    );
  const bandeja = llegaA(`${cual}-${lengua}`, estado);
  if (bandeja === undefined) return NaN;
  return elNumeroDe(lengua === 'java' ? `${bandeja}-x` : (llegaA(`${bandeja}-x`, estado) ?? ''), estado);
};
const numeroDe = (cual: 'n' | 'm', lengua: Lengua, estado: Estado): number => {
  const objeto = lengua === 'c' ? undefined : llegaA(`${cual}-${lengua}`, estado);
  return elNumeroDe(objeto ?? `${cual}-${lengua}-valor`, estado);
};

const salidaDe = (
  { pasos }: { readonly pasos: readonly { readonly id: string; readonly salida: string }[] },
  paso: string,
): string => pasos.find(({ id }) => id === paso)?.salida ?? '';
/** Lo que sigue a `empieza` en la salida de un programa. */
const tras = (paso: string, empieza: string): string => {
  const renglon = salidaDe(cambios, paso)
    .split('\n')
    .find((uno) => uno.startsWith(empieza));
  if (renglon === undefined) throw new RangeError(`Ningún renglón de «${paso}» empieza por «${empieza}»`);
  return renglon.slice(empieza.length);
};
const cifras = (texto: string): readonly number[] => (texto.match(/\d+/gu) ?? []).map(Number);
const alFinal = (caso: string): Estado =>
  estadoDelPaso(caso, (lamina.recorridos.find(({ id }) => id === caso)?.pasos.length ?? 0) - 1);

describe('en reposo se lee lo que escribe cada programa', () => {
  it.each(['c', 'java', 'python'] as const)('%s', (lengua) => {
    const [p, q] = [equisDe('p', lengua, REPOSO), equisDe('q', lengua, REPOSO)];
    const [n, m] = [numeroDe('n', lengua, REPOSO), numeroDe('m', lengua, REPOSO)];
    expect(`p.x = ${String(p)}, q.x = ${String(q)}\nn = ${String(n)}, m = ${String(m)}\n`).toBe(
      salidaDe(modelos, lengua),
    );
  });
});

describe('en C', () => {
  const enteros = (cual: string): readonly number[] => {
    const bytes = tras('c', `${cual}: `).split(' ');
    return [0, 4].flatMap((desde) => (bytes[desde] === undefined ? [] : [Number.parseInt(bytes[desde], 16)]));
  };

  it('la partícula y su copia tienen los números de sus bytes', () => {
    const estado = alFinal('dos-particulas');
    for (const cual of ['p', 'q'] as const)
      expect([0, 1].map((campo) => elNumeroDe(`${cual}-c-${String(campo)}`, estado))).toEqual(enteros(cual));
  });

  it('los dos números, también', () => {
    const estado = alFinal('un-numero-en-c');
    for (const cual of ['n', 'm'] as const) expect([numeroDe(cual, 'c', estado)]).toEqual(enteros(cual));
  });

  it('con un puntero se llega a la partícula de `p`', () => {
    const estado = alFinal('c-con-un-puntero');
    expect([equisDe('p', 'c', estado), equisDe('q', 'c', estado)]).toEqual(
      cifras(salidaDe(modelos, 'con-puntero')),
    );
    expect(loQuePone('q-c-0', estado)).toBe('');
  });

  it('la flecha llega al primer byte de `p`, que es donde empieza `x`', () => {
    const estado = alFinal('c-con-un-puntero');
    const [hilo, equis] = [el('q-c-cordel', estado), el('p-c-0', estado)];
    if (hilo.forma !== 'hilo' || equis.forma !== 'caja') throw new TypeError('Falta la flecha o el campo');
    const desdeElPrincipio = hilo.hasta[0] - (equis.en[0] - equis.mide[0] / 2);
    // Un campo de cuatro bytes, repartido a lo ancho de su ficha.
    expect(Math.floor((desdeElPrincipio / equis.mide[0]) * 4)).toBe(0);
  });
});

describe('en Java', () => {
  it('con otro `new`, el 9 cae en la segunda', () => {
    const estado = alFinal('java-otro-new');
    expect([equisDe('p', 'java', estado), equisDe('q', 'java', estado)]).toEqual(
      cifras(tras('java', 'con otro new: ')),
    );
  });

  it('con `null`, la partícula sigue con `p`, y la excepción salta al querer llegar a un campo', () => {
    const [, sinNada, falla] = [0, 1, 2].map((paso) => estadoDelPaso('java-null', paso));
    if (sinNada === undefined || falla === undefined) throw new RangeError('Faltan pasos');
    expect([equisDe('p', 'java', sinNada)]).toEqual(cifras(tras('java', 'con null: ')));
    expect(llegaA('q-java', sinNada)).toBeUndefined();
    expect(loQuePone('q-java-null', sinNada)).toBe('null');
    expect([sinNada, falla].map((estado) => loQuePone('q-java-aviso', estado))).toEqual([
      '',
      'NullPointerException',
    ]);
  });

  it('dos `Integer` llevan al mismo 5 hasta que uno pasa al 6', () => {
    const [, copiada, cambiada] = [0, 1, 2].map((paso) => estadoDelPaso('java-con-integer', paso));
    if (copiada === undefined || cambiada === undefined) throw new RangeError('Faltan pasos');
    expect(String(llegaA('n-java', copiada) === llegaA('m-java', copiada))).toBe(
      tras('java', 'con Integer, después de m = n: '),
    );
    expect([numeroDe('n', 'java', cambiada), numeroDe('m', 'java', cambiada)]).toEqual(
      cifras(tras('java', 'con Integer, después de m = 6: ')),
    );
  });
});

describe('en Python', () => {
  it('con otra partícula, el 9 cae en la segunda', () => {
    const estado = alFinal('python-otra-particula');
    expect([equisDe('p', 'python', estado), equisDe('q', 'python', estado)]).toEqual(
      cifras(tras('python', 'con otra Particula(): ')),
    );
  });

  it('con una copia hay dos partículas y un solo 3', () => {
    const estado = alFinal('python-una-copia');
    const [mismaParticula, mismoTres] = [
      llegaA('p-python', estado) === llegaA('q-python', estado),
      llegaA('objeto-python-v', estado) === llegaA('objeto-python-otra-v', estado),
    ].map((si) => (si ? 'True' : 'False'));
    expect(`${mismaParticula ?? ''} · el mismo 3: ${mismoTres ?? ''}`).toBe(
      tras('python', 'la misma partícula: '),
    );
    expect([equisDe('p', 'python', estado), equisDe('q', 'python', estado)]).toEqual(
      cifras(salidaDe(modelos, 'con-copia')),
    );
  });

  it('sin `p` se sigue llegando por `q`, y sin ninguno la partícula se va', () => {
    const [, sinP, sinNadie, seFue] = [0, 1, 2, 3].map((paso) => estadoDelPaso('quitar-los-nombres', paso));
    if (sinP === undefined || sinNadie === undefined || seFue === undefined)
      throw new RangeError('Faltan pasos');
    expect(llegaA('p-python', sinP)).toBeUndefined();
    expect([equisDe('q', 'python', sinP)]).toEqual(cifras(tras('python', 'sin p, q.x sigue valiendo ')));
    expect(llegaA('q-python', sinNadie)).toBeUndefined();
    // Los campos llegan todavía a sus números cuando ya no la nombra nadie, y dejan de llegar cuando se va.
    expect([sinNadie, seFue].map((estado) => llegaA('objeto-python-x', estado))).toEqual([
      'nueve',
      undefined,
    ]);
    expect(salidaDe(cambios, 'python')).toMatch(/sin p.*\n {2}se va una partícula\nsin q\n/u);
  });

  it('un nombre pasa de un `int` a un `str`', () => {
    const estado = alFinal('a-un-texto');
    const [deN, deM] = (['n', 'm'] as const).map(
      (cual) => loQuePone(llegaA(`${cual}-python`, estado) ?? '', estado).split(' ')[0],
    );
    expect(`${deN ?? ''} y m es ${deM ?? ''}`).toBe(tras('python', 'n es '));
  });

  it('con un 6 escrito dentro del 5, los dos nombres dan 6', () => {
    const estado = alFinal('el-cinco-forzado');
    const [n, m] = cifras(salidaDe(cambios, 'forzar'));
    expect([numeroDe('n', 'python', estado), numeroDe('m', 'python', estado)]).toEqual([n, m]);
  });
});

it('en cada paso se enciende la pieza de la que se habla, y nada de los otros dos lenguajes', () => {
  const lenguaDe = new Map(lamina.piezas.map(({ id, padre }) => [id, padre ?? id]));
  for (const { id, pasos } of lamina.recorridos)
    pasos.forEach(({ pieza }, i) => {
      const encendidas = montaje(estadoDelPaso(id, i))
        .solidos.filter(({ luz = 0 }) => luz > 0.5)
        .map((solido) => solido.pieza ?? '');
      const donde = `${id}, paso ${String(i + 1)}`;
      expect(encendidas, donde).toContain(pieza);
      expect([...new Set(encendidas.map((una) => lenguaDe.get(una)))], donde).toEqual([lenguaDe.get(pieza)]);
    });
});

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

it('los mensajes que se citan son los que dan los programas', () => {
  const contado = Object.values(RELATOS)
    .flatMap(({ apartados }) => apartados.flatMap(({ parrafos }) => parrafos))
    .join('\n');
  const dicho = JSON.stringify(cambios.pasos).replaceAll('\\"', '"');
  for (const mensaje of [
    'assignment to expression with array type',
    'Cannot assign field "x" because "q" is null',
    "NameError: name 'p' is not defined",
    'TypeError: can only concatenate str (not "int") to str',
    '00 00 00 00 03 00 00 00',
    '05 00 00 00',
  ]) {
    expect(contado).toContain(mensaje);
    expect(dicho).toContain(mensaje);
  }
});
