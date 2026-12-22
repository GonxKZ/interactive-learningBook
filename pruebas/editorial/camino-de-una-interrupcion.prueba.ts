import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-camino-de-una-interrupcion/lamina.ts';
import {
  atender,
  avisar,
  EN_CALMA,
  entrar,
  estadoDelPaso,
  HISTORIAS,
  REPOSO,
  laQueToca,
  loQueSeVe,
  montaje,
  NUMERO,
  salir,
} from '#contenido/laminas/lam-camino-de-una-interrupcion/montaje.ts';
import type { EstadoDelCamino, Momento } from '#contenido/laminas/lam-camino-de-una-interrupcion/montaje.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const cerrada: EstadoDelCamino = { ...EN_CALMA, primask: 1 };
const conLetra = entrar(avisar(EN_CALMA, 'letra'));
const conBoton = entrar(avisar(EN_CALMA, 'boton'));
const anidados = entrar(avisar(conBoton, 'letra'));

const solido = (estado: Momento, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
const nombres = (estado: Momento): readonly string[] => montaje(estado).solidos.map(({ id }) => id);
const historia = (id: string): readonly Momento[] => HISTORIAS[id] ?? [];

describe('el camino de un aviso', () => {
  it('avisar dos veces deja lo mismo que avisar una', () => {
    const una = avisar(cerrada, 'letra');
    expect(avisar(una, 'letra')).toEqual(una);
  });

  it('con la puerta cerrada no entra nadie, y el aviso se queda apuntado', () => {
    const espera = avisar(cerrada, 'letra');
    expect(laQueToca(espera)).toBeNull();
    expect(entrar(espera)).toBe(espera);
    expect(entrar({ ...espera, primask: 0 }).activas).toEqual(['letra']);
  });

  it('la letra interrumpe al botón, y el botón a la letra no', () => {
    expect(anidados).toMatchObject({ activas: ['boton', 'letra'], marcos: 2, pendientes: [] });
    expect(entrar(avisar(conLetra, 'boton'))).toMatchObject({
      activas: ['letra'],
      marcos: 1,
      pendientes: ['boton'],
    });
  });

  it('si esperan las dos, va antes la letra', () => {
    expect(laQueToca(avisar(avisar(EN_CALMA, 'boton'), 'letra'))).toBe('letra');
  });

  it('al salir saca el marco si no espera nadie', () => {
    expect(salir(atender(conLetra))).toEqual(EN_CALMA);
    expect(salir(atender(anidados))).toMatchObject({ activas: ['boton'], marcos: 1 });
  });

  it('al salir encadena con quien espera, sin tocar la pila', () => {
    const espera = atender(avisar(conLetra, 'boton'));
    expect(salir(espera)).toMatchObject({ activas: ['boton'], marcos: 1, pendientes: [] });
  });

  it('si el manejador no baja la bandera, vuelve a entrar una y otra vez', () => {
    expect(salir(conBoton)).toEqual(conBoton);
  });

  it('sin manejador en marcha no hay nada que atender ni de dónde salir', () => {
    expect(atender(EN_CALMA)).toBe(EN_CALMA);
    expect(salir(EN_CALMA)).toBe(EN_CALMA);
  });
});

describe('las historias', () => {
  it('son los recorridos de la lámina, paso a paso', () => {
    expect(Object.entries(HISTORIAS).map(([id, estados]) => [id, estados.length])).toEqual(
      lamina.recorridos.map(({ id, pasos }) => [id, pasos.length]),
    );
  });

  it('hay dos marcos solo cuando se interrumpe a un manejador', () => {
    const maximo = (id: string) => Math.max(...historia(id).map(({ marcos }) => marcos));
    expect(Object.keys(HISTORIAS).map(maximo)).toEqual([1, 2, 1, 1]);
  });

  it.each(['una-sola', 'otra-mas-urgente', 'dos-seguidas'])('«%s» acaba como empezó', (id) => {
    expect(historia(id).at(-1)).toEqual(EN_CALMA);
  });

  it('con la puerta cerrada, la letra espera a que se abra', () => {
    expect(historia('puerta-cerrada').map(({ activas }) => activas.length)).toEqual([0, 0, 0, 0, 0, 1]);
  });
});

describe('lo que se ve en cada paso', () => {
  /** Lo que está encendido, en las palabras del texto. */
  const encendido = (momento: Momento): string => {
    const { salen, pendientes, corre, leida, enLr, pide } = loQueSeVe(momento);
    return [
      momento.banderas.length > 0 && 'bandera',
      salen.length > 0 && 'cable',
      pendientes.length > 0 && 'pendiente',
      pide && 'pide paso',
      momento.marcos > 0 && `${momento.marcos} marco`,
      leida !== null && `casilla ${16 + NUMERO[leida]}`,
      enLr > 0 && 'lr',
      !corre && 'nadie corre',
    ]
      .filter((algo) => algo !== false)
      .join(', ');
  };

  it('«Llega una letra» no enciende nada antes de contarlo', () => {
    const entera = '1 marco, casilla 53, lr';
    expect(historia('una-sola').map(encendido)).toEqual([
      'bandera',
      'bandera, cable',
      'bandera, cable, pendiente',
      'bandera, cable, pendiente',
      'bandera, cable, pendiente, pide paso',
      'bandera, cable, pendiente, pide paso, nadie corre',
      'bandera, cable, pendiente, 1 marco, nadie corre',
      'bandera, cable, pendiente, 1 marco, casilla 53, nadie corre',
      `bandera, cable, pendiente, ${entera}, nadie corre`,
      entera,
      entera,
      '',
      '',
    ]);
  });

  it('«El botón espera» lee la casilla 22 con el marco del programa todavía en la pila', () => {
    expect(historia('dos-seguidas').map(encendido)).toEqual([
      '1 marco, casilla 53, lr',
      'bandera, 1 marco, casilla 53, lr',
      'bandera, cable, pendiente, 1 marco, casilla 53, lr',
      'bandera, cable, pendiente, 1 marco, casilla 53, lr',
      'bandera, cable, pendiente, 1 marco, nadie corre',
      'bandera, cable, pendiente, 1 marco, casilla 22, nadie corre',
      '1 marco, casilla 22, lr',
      '',
    ]);
  });

  it('con las interrupciones cerradas, la petición se apunta y no pide paso hasta que se abren', () => {
    expect(historia('puerta-cerrada').map(encendido)).toEqual([
      '',
      'bandera',
      'bandera, cable, pendiente',
      'bandera, cable, pendiente',
      'bandera, cable, pendiente, pide paso',
      'bandera, cable, 1 marco, casilla 53, lr',
    ]);
  });

  it('cada paso de la lámina tiene su estado, y uno que no existe es un error', () => {
    for (const { id, pasos } of lamina.recorridos)
      for (const paso of pasos.keys()) expect(estadoDelPaso(id, paso)).toBe(historia(id)[paso]);
    expect(() => estadoDelPaso('una-sola', 13)).toThrow('no tiene el paso 13');
    expect(() => estadoDelPaso('otro', 0)).toThrow('de «otro»');
  });

  it('una petición que no ha salido del periférico no apaga la que ya estaba pendiente', () => {
    const dos: Momento = { ...avisar(avisar(cerrada, 'boton'), 'letra'), parte: 'bandera' };
    expect(loQueSeVe(dos)).toMatchObject({ salen: ['boton'], pendientes: ['boton'] });
  });
});

/** Las esquinas de todo lo que tiene medidas, contando las copias, con la lámina abierta o cerrada. */
function esquinas(
  momento: Momento,
  abierta: boolean,
): readonly { readonly id: string; readonly donde: V3 }[] {
  const ceroUno = [0, 1];
  return montaje(momento).solidos.flatMap((uno) => {
    if (!('mide' in uno)) return [];
    const { id, en, mide, aparte = [0, 0, 0], copias } = uno;
    const { cuantas, paso } = copias ?? { cuantas: [1, 1, 1], paso: [0, 0, 0] };
    const lado = (eje: 0 | 1 | 2, extremo: number, base: number) =>
      en[eje] +
      (abierta ? aparte[eje] : 0) +
      (extremo - base) * mide[eje] +
      extremo * (cuantas[eje] - 1) * paso[eje];
    return ceroUno.flatMap((x) =>
      ceroUno.flatMap((y) =>
        ceroUno.map((z) => ({ id, donde: [lado(0, x, 0.5), lado(1, y, 0), lado(2, z, 0.5)] as const })),
      ),
    );
  });
}

describe('el montaje', () => {
  it('con un marco en la pila tiene un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = new Set(montaje(conLetra).solidos.map(({ pieza }) => pieza));
    expect(montadas).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it.each([
    ['en reposo', REPOSO],
    ['con un marco', conLetra],
    ['con dos marcos', anidados],
  ])('cabe entero en 4 × 3 %s, cerrado y abierto', (_, momento) => {
    const camara = camaraDe(montaje(momento).pose, { ancho: 4, alto: 3 });
    const fuera = [false, true].flatMap((abierta) =>
      esquinas(momento, abierta).flatMap(({ id, donde }) => {
        const { x, y } = proyectar(camara, donde);
        return Math.min(x, y) < 0.03 || Math.max(x, y) > 0.97
          ? [`${id} en ${x.toFixed(2)}, ${y.toFixed(2)}`]
          : [];
      }),
    );
    expect(fuera).toEqual([]);
  });

  it.each([
    ['conLetra', conLetra, 'letra'],
    ['conBoton', conBoton, 'boton'],
    ['anidados', anidados, 'letra'],
    ['mientras se lee', { ...conBoton, parte: 'casilla' } satisfies Momento, 'boton'],
  ])('al abrir, el hilo de la tabla sube con su casilla y con su hoja: %s', (_, momento, fuente) => {
    const suben = ['de-la-tabla-al-manejador', `casilla-${fuente}`, `hoja-${fuente}`].map((id) => {
      const { aparte, turno } = solido(momento, id) ?? {};
      return { aparte, turno };
    });
    expect(suben[0]?.aparte).toBeDefined();
    expect(new Set(suben.map((uno) => JSON.stringify(uno))).size).toBe(1);
  });

  it('la mesa no se levanta hasta que han subido las hojas que lleva encima', () => {
    const turno = (id: string) => solido(anidados, id)?.turno ?? 0;
    for (const id of ['hoja-programa', 'hoja-boton', 'hoja-letra', 'etiqueta-de-lr'])
      expect(turno('mesa')).toBeGreaterThan(turno(id));
  });

  it('no repite nombres', () => {
    expect(new Set(nombres(anidados)).size).toBe(nombres(anidados).length);
  });

  it('entre estados solo aparecen y desaparecen las palabras de la pila y el hilo de la casilla que se lee', () => {
    const fijas = (estado: Momento) => nombres(estado).filter((id) => !/^marco-\d|^de-la-tabla/u.test(id));
    for (const estados of Object.values(HISTORIAS))
      for (const estado of estados) expect(fijas(estado)).toEqual(nombres(REPOSO));
    const palabras = (estado: Momento) => nombres(estado).filter((id) => /^marco-\d/u.test(id)).length;
    expect([REPOSO, conLetra, anidados].map(palabras)).toEqual([0, 8, 16]);
  });

  it('enciende la casilla del número de cada interrupción', () => {
    const encendidas = (estado: EstadoDelCamino) =>
      [...(solido(estado, 'pendientes')?.copias?.luces ?? [])].flatMap((luz, i) => (luz === 255 ? [i] : []));
    // En cada fila de 32, la de más a la izquierda es la 31.
    const lugar = (numero: number) => Math.floor(numero / 32) * 32 + 31 - (numero % 32);
    expect(encendidas(EN_CALMA)).toEqual([]);
    expect(encendidas(avisar(EN_CALMA, 'boton'))).toEqual([lugar(NUMERO.boton)]);
    expect(encendidas(avisar(EN_CALMA, 'letra'))).toEqual([lugar(NUMERO.letra)]);
  });

  it('pone encima de la mesa la hoja que corre, y solo a esa le da luz', () => {
    const conLuz = (estado: EstadoDelCamino) =>
      montaje(estado).solidos.flatMap(({ id, luz }) =>
        id.startsWith('hoja-') && (luz ?? 0) > 0 ? [id] : [],
      );
    expect(conLuz(EN_CALMA)).toEqual(['hoja-programa']);
    expect(conLuz(conBoton)).toEqual(['hoja-boton']);
    expect(conLuz(anidados)).toEqual(['hoja-letra']);
    const altura = (id: string) => solido(anidados, id)?.en[1] ?? 0;
    expect(altura('hoja-letra')).toBeGreaterThan(altura('hoja-boton'));
    expect(altura('hoja-boton')).toBeGreaterThan(altura('hoja-programa'));
  });

  it('la hoja que se pone encima deja a la vista el nombre de la de debajo', () => {
    const [programa, boton, letra] = ['hoja-programa', 'hoja-boton', 'hoja-letra'].map((id) =>
      solido(anidados, id),
    );
    for (const [debajo, encima] of [
      [programa, boton],
      [boton, letra],
    ]) {
      const nombre = debajo?.impresos?.[0];
      const fondo = encima !== undefined && 'mide' in encima ? encima.mide[2] : Infinity;
      const loQueTapa = (encima?.en[2] ?? 0) + fondo / 2;
      expect((debajo?.en[2] ?? 0) + (nombre?.en[1] ?? 0) - (nombre?.cuerpo ?? 0) / 2).toBeGreaterThan(
        loQueTapa,
      );
    }
  });

  it('escribe en LR el número con el que se vuelve', () => {
    const enLr = (estado: EstadoDelCamino) => solido(estado, 'etiqueta-de-lr')?.impresos?.[0]?.texto;
    expect([EN_CALMA, conBoton, anidados].map(enLr)).toEqual(['LR', '0xFFFFFFF9', '0xFFFFFFF1']);
  });

  it('la puerta es más alta cuando PRIMASK vale 1, y no se mete en el silicio', () => {
    const [alta, baja] = [cerrada, EN_CALMA].map((estado) => solido(estado, 'puerta'));
    expect([alta, baja].map((puerta) => puerta !== undefined && 'mide' in puerta && puerta.mide)).toEqual([
      [0.4, 3, 7],
      [0.4, 0.4, 7],
    ]);
    expect(alta?.en).toEqual(baja?.en);
    expect(baja?.en[1]).toBeGreaterThanOrEqual(0.6);
  });

  it('la petición llega a la mesa solo si puede entrar', () => {
    const luz = (estado: EstadoDelCamino) => solido(estado, 'peticion')?.luz;
    expect(luz(avisar(EN_CALMA, 'letra'))).toBe(1);
    expect(luz(avisar(cerrada, 'letra'))).toBe(0);
    expect(luz(avisar(conLetra, 'boton'))).toBe(0);
  });

  it('apila xPSR abajo y R0 arriba', () => {
    const alturas = montaje(anidados).solidos.filter(({ id }) => /^marco-\d/u.test(id));
    expect(alturas.map(({ en }) => en[1])).toEqual([...alturas.map(({ en }) => en[1])].sort((a, b) => a - b));
    expect(alturas.at(0)?.pieza).toBe('marco-xpsr');
    expect(alturas.at(-1)?.pieza).toBe('marco-r0');
  });
});
