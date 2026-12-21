/**
 * Lo que se exige a la `Vista` de una mesa, sin abrir un navegador: se dibuja en los estados de sus escenas y
 * se compara lo dibujado con lo que declara el motor. Pasa por todas las vistas registradas desde
 * `pruebas/laboratorio/vistas.propiedades.ts`, sin que su autor tenga que pedir nada.
 *
 * Lo que solo se sabe midiendo (que nada se pise, se corte o quede tapado) se mira en Chrome, en
 * `pruebas/navegador/vistas.navegador.ts`.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { congelar } from '#aplicacion/laboratorio/datos.ts';
import { crearExaminador } from '#aplicacion/laboratorio/examen.ts';
import type { Examinador } from '#aplicacion/laboratorio/examen.ts';
import { intentar, mensajeDe } from '#aplicacion/laboratorio/revisor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { repartir, SIN_ATENCION } from '../atributos.ts';
import type { Ajuste, Dibujo, PropiedadesDeVista, VistaRegistrada } from '../vista.ts';
import { leerDibujo } from './dibujado.ts';
import type { Elemento } from './dibujado.ts';
import { momentosDe } from './momentos.ts';
import type { Momento } from './momentos.ts';

export type ReglaDeVista =
  /** Se dibuja en cualquier estado y siempre igual. */
  | 'dibujo'
  /** Cada pieza que existe se ve una vez, y no se ve ninguna que no exista. */
  | 'piezas'
  | 'relaciones'
  /** Lo que cambia en el motor cambia en el dibujo. */
  | 'cambios'
  /** Ningún `id` se repite cuando la misma vista está varias veces en la página. */
  | 'identificadores'
  /** En papel no queda nada que haya que pulsar. */
  | 'papel'
  | 'controles'
  | 'ajustes'
  | 'acciones';

export interface DefectoDeVista {
  readonly regla: ReglaDeVista;
  /** «escena «sb», paso 3, en papel». */
  readonly donde: string;
  readonly mensaje: string;
}

export interface OpcionesDeRevisionDeVista {
  /** Estados que se dibujan en cada historia, contando los de la historia que se cuenta sola. Por omisión, 60. */
  readonly estados?: number;
}

const ESTADOS = 60;
/** Pasos que se dibujan de la historia que empieza con cada valor de un ajuste. */
const PASOS_POR_AJUSTE = 4;
/** Defectos de una misma regla que se cuentan: los demás suelen ser el mismo con otras palabras. */
const DEFECTOS_POR_REGLA = 3;

type Medio = 'pantalla' | 'papel';
const EN: Readonly<Record<Medio, string>> = { pantalla: 'en pantalla', papel: 'en papel' };

const CONTROLES = new Set(['button', 'input', 'select', 'textarea', 'a']);
/** Lo que reparte `pieza(id)` y no depende de lo que haga el lector. */
const REPARTIDOS = ['role', 'tabindex', 'aria-label'] as const;

type Anotar = (regla: ReglaDeVista, donde: string, mensaje: string) => void;

function crearLibreta(): { readonly defectos: readonly DefectoDeVista[]; readonly anotar: Anotar } {
  const defectos: DefectoDeVista[] = [];
  return {
    defectos,
    anotar: (regla, donde, mensaje) => {
      const suyos = defectos.filter((defecto) => defecto.regla === regla);
      if (suyos.length >= DEFECTOS_POR_REGLA || suyos.some((defecto) => defecto.mensaje === mensaje)) return;
      defectos.push({ regla, donde, mensaje });
    },
  };
}

/** `pieza` y `relacion` sin nada que cuente cómo está la pieza: lo que quede distinto lo ha dibujado la vista. */
const SIN_CONTAR_NADA: Pick<PropiedadesDeVista<unknown, unknown, unknown, unknown>, 'pieza' | 'relacion'> = {
  pieza: (id) => ({
    'data-pieza': id,
    'data-elegida': undefined,
    'data-senalada': undefined,
    'data-cambiada': undefined,
    'data-vecina': undefined,
    role: undefined,
    tabIndex: undefined,
    'aria-label': undefined,
  }),
  relacion: (desde, hacia) => ({
    'data-relacion': `${desde} ${hacia}`,
    'data-desde': desde,
    'data-hacia': hacia,
    'data-encendida': undefined,
  }),
};

function revisarPiezas<Estado>(
  examinador: Examinador<Estado>,
  estado: Estado,
  elementos: readonly Elemento[],
  esperados: (id: string) => Readonly<Record<string, unknown>>,
  donde: string,
  anotar: Anotar,
): void {
  const dibujadas = Map.groupBy(
    elementos.filter(({ atributos }) => atributos.has('data-pieza')),
    ({ atributos }) => atributos.get('data-pieza') ?? '',
  );
  for (const { id, nombre } of examinador.todas(estado)) {
    if (!dibujadas.has(id)) anotar('piezas', donde, `No se dibuja «${id}» (${nombre}), que existe`);
  }
  for (const [id, suyos] of dibujadas) {
    if (examinador.examinar(estado, id) === null) {
      anotar('piezas', donde, `Se dibuja «${id}», y en este estado no existe esa pieza`);
      continue;
    }
    if (suyos.length > 1) {
      anotar(
        'piezas',
        donde,
        `«${id}» está en ${suyos.length} elementos. pieza('${id}') va en uno: el banco no sabría cuál mover`,
      );
    }
    const reparte = esperados(id);
    const cambiados = REPARTIDOS.filter((nombre) => {
      const esperado = reparte[nombre === 'tabindex' ? 'tabIndex' : nombre];
      const suyo = suyos[0]?.atributos.get(nombre);
      return suyo !== (esperado === undefined ? undefined : String(esperado));
    });
    if (cambiados.length > 0) {
      anotar(
        'piezas',
        donde,
        `El elemento de «${id}» no conserva lo que reparte pieza('${id}'): ${cambiados.join(', ')}`,
      );
    }
  }
}

function revisarRelaciones<Estado>(
  examinador: Examinador<Estado>,
  estado: Estado,
  elementos: readonly Elemento[],
  donde: string,
  anotar: Anotar,
): void {
  for (const { atributos } of elementos) {
    if (!atributos.has('data-relacion')) continue;
    const desde = atributos.get('data-desde') ?? '';
    const hacia = atributos.get('data-hacia') ?? '';
    const suyas = examinador.examinar(estado, desde)?.relaciones ?? [];
    if (!suyas.some((una) => una.hacia === hacia && una.enLamina === undefined)) {
      anotar(
        'relaciones',
        donde,
        `Se dibuja una flecha de «${desde}» a «${hacia}» que «${desde}» no declara`,
      );
    }
  }
}

const idsDe = (elementos: readonly Elemento[]): readonly string[] =>
  elementos.flatMap(({ atributos }) => atributos.get('id') ?? []);

function revisarIdentificadores(
  una: readonly Elemento[],
  otra: readonly Elemento[],
  donde: string,
  anotar: Anotar,
): void {
  const ids = idsDe(una);
  const enLaOtra = new Set(idsDe(otra));
  for (const [lugar, id] of ids.entries()) {
    if (ids.indexOf(id) !== lugar)
      anotar('identificadores', donde, `El id «${id}» está dos veces en el dibujo`);
    else if (enLaOtra.has(id)) {
      anotar(
        'identificadores',
        donde,
        `El id «${id}» está escrito a mano, y se repite en cuanto la vista sale dos veces en la página. Hazlo con useId`,
      );
    }
  }
}

function revisarControles(elementos: readonly Elemento[], medio: Medio, donde: string, anotar: Anotar): void {
  for (const { etiqueta, atributos, texto } of elementos) {
    if (!CONTROLES.has(etiqueta)) continue;
    if (medio === 'papel') {
      anotar('papel', donde, `Queda un <${etiqueta}> en papel, donde no hay nada que pulsar`);
      continue;
    }
    const nombre = atributos.get('aria-label') ?? atributos.get('aria-labelledby') ?? texto;
    if (etiqueta !== 'input' && etiqueta !== 'select' && nombre.trim() === '') {
      anotar('controles', donde, `Un <${etiqueta}> no dice qué hace: le falta texto o aria-label`);
    }
  }
}

/** Los valores de un ajuste que se prueban: todos los que hay, o los de los extremos. */
function configuracionesDe<Configuracion>(
  ajuste: Ajuste<Configuracion>,
  configuracion: Configuracion,
  falla: (mensaje: string) => void,
): readonly { readonly valor: string; readonly configuracion: Configuracion }[] {
  const probar = <Valor extends string | number | boolean>(
    valores: readonly Valor[],
    leer: (de: Configuracion) => Valor,
    poner: (en: Configuracion, valor: Valor) => Configuracion,
  ) =>
    valores.map((valor) => {
      const nueva = poner(configuracion, valor);
      const leido = leer(nueva);
      if (leido !== valor) falla(`Al poner ${String(valor)}, se lee ${String(leido)}`);
      return { valor: String(valor), configuracion: nueva };
    });
  switch (ajuste.clase) {
    case 'activar':
      return probar([false, true], ajuste.leer, ajuste.poner);
    case 'elegir': {
      const valores = ajuste.opciones.map(({ valor }) => valor);
      const actual = ajuste.leer(configuracion);
      if (!valores.includes(actual)) falla(`De partida vale «${actual}», que no es ninguna de sus opciones`);
      if (new Set(valores).size < valores.length) falla('Dos de sus opciones tienen el mismo valor');
      return probar(valores, ajuste.leer, ajuste.poner);
    }
    case 'numero': {
      const { minimo, maximo, salto = 1 } = ajuste;
      const actual = ajuste.leer(configuracion);
      if (actual < minimo || actual > maximo) {
        falla(`De partida vale ${actual}, fuera de lo que deja elegir (de ${minimo} a ${maximo})`);
      }
      const ultimo = minimo + Math.floor((maximo - minimo) / salto) * salto;
      const medio = minimo + Math.floor((ultimo - minimo) / salto / 2) * salto;
      return probar([...new Set([minimo, medio, ultimo])], ajuste.leer, ajuste.poner);
    }
    case 'texto': {
      const texto = ajuste.leer(configuracion);
      const vuelta = ajuste.poner(configuracion, texto);
      if (typeof vuelta === 'object' && vuelta !== null && 'error' in vuelta) {
        falla(`No admite el texto que él mismo enseña: ${String(vuelta.error)}`);
        return [];
      }
      // Lo que escribe el lector a medias se contesta con una frase, no con una excepción.
      for (const roto of ['', '\u0000', texto.slice(0, Math.ceil(texto.length / 2))]) {
        ajuste.poner(configuracion, roto);
      }
      return [];
    }
  }
}

function revisar<Configuracion, Estado, Accion, Suceso>(
  { motor, escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  dibujo: Dibujo<Configuracion, Estado, Accion, Suceso>,
  { estados = ESTADOS }: OpcionesDeRevisionDeVista,
): readonly DefectoDeVista[] {
  type SuMomento = Momento<Configuracion, Estado, Accion, Suceso>;
  type SusPropiedades = PropiedadesDeVista<Configuracion, Estado, Accion, Suceso>;
  const { defectos, anotar } = crearLibreta();
  const examinador = crearExaminador(motor);
  const nada = (): void => undefined;

  const pintar = (propiedades: SusPropiedades, prefijo = 'una-'): string =>
    renderToStaticMarkup(createElement(dibujo.Vista, propiedades), { identifierPrefix: prefijo });

  const propiedadesDe = ({ escena, instante }: SuMomento, medio: Medio): SusPropiedades => {
    const { configuracion, estado, anterior, sucesos, paso, pasos } = instante;
    const manda = medio === 'pantalla';
    return {
      ...{ configuracion, estado, anterior, sucesos, paso, pasos, escena, medio },
      ...repartir(examinador, instante, SIN_ATENCION, medio),
      actuar: manda ? nada : null,
      irA: manda ? nada : null,
    };
  };

  /** El dibujo de un estado sin nada que venga del paso: dos iguales son el mismo dibujo. */
  const soloElEstado = (momento: SuMomento, medio: Medio): string =>
    pintar({
      ...propiedadesDe(momento, medio),
      ...SIN_CONTAR_NADA,
      ...{ anterior: null, sucesos: [], paso: 0, pasos: 0 },
    });

  const enQueSeDiferencian = (uno: Estado, otro: Estado): string | null => {
    const ids = new Set([...examinador.todas(uno), ...examinador.todas(otro)].map(({ id }) => id));
    for (const id of ids) {
      if (!examinador.haCambiado(uno, otro, id)) continue;
      const [antes, ahora] = [uno, otro].map(
        (estado) => examinador.examinar(estado, id)?.valor ?? 'no existe',
      );
      return antes === ahora ? `«${id}» no está igual` : `«${id}»: «${antes}» y «${ahora}»`;
    }
    return null;
  };

  const revisarMomento = (momento: SuMomento, medio: Medio): boolean => {
    const donde = `${momento.lugar}, ${EN[medio]}`;
    const { estado } = momento.instante;
    const propiedades = propiedadesDe(momento, medio);
    const intento = intentar(() => pintar(propiedades));
    if (!intento.ok) {
      anotar('dibujo', donde, `La vista falla: ${mensajeDe(intento.error)}`);
      return false;
    }
    if (pintar(propiedades) !== intento.valor) {
      anotar('dibujo', donde, 'Con las mismas propiedades no se dibuja dos veces igual');
    }
    const elementos = leerDibujo(intento.valor);
    revisarPiezas(examinador, estado, elementos, (id) => ({ ...propiedades.pieza(id) }), donde, anotar);
    revisarRelaciones(examinador, estado, elementos, donde, anotar);
    revisarIdentificadores(elementos, leerDibujo(pintar(propiedades, 'otra-')), donde, anotar);
    revisarControles(elementos, medio, donde, anotar);
    return true;
  };

  /** Los botones que el banco pone con lo que dice `acciones`. */
  const revisarAcciones = ({ lugar, instante: { estado } }: SuMomento): void => {
    for (const accion of dibujo.acciones?.(estado) ?? []) {
      const descripcion = motor.describir(accion, estado);
      const { estado: despues } = motor.reducir(estado, accion);
      if (enQueSeDiferencian(estado, despues) === null) {
        anotar('acciones', lugar, `Se ofrece «${descripcion}», que ahora no cambia ninguna pieza`);
      }
    }
  };

  const ajustables = dibujo.ajustables ?? ['libre'];
  const ajustes = dibujo.ajustes ?? [];
  const nombres = escenarios.map(({ id }) => id);
  for (const nombre of dibujo.ajustables ?? []) {
    if (!nombres.includes(nombre)) anotar('ajustes', 'ajustables', `No hay ninguna escena «${nombre}»`);
  }
  if (ajustes.length > 0 && !ajustables.some((nombre) => nombres.includes(nombre))) {
    anotar(
      'ajustes',
      'ajustables',
      'Los ajustes no salen en ninguna escena: falta una que se llame «libre» o decir cuáles los enseñan',
    );
  }
  for (const [lugar, { id }] of ajustes.entries()) {
    if (ajustes.findIndex((otro) => otro.id === id) !== lugar) {
      anotar('ajustes', `ajuste «${id}»`, 'Hay dos ajustes con el mismo nombre');
    }
  }

  for (const escena of escenarios) {
    const intento = intentar(() =>
      momentosDe(motor, escena, (estado) => dibujo.acciones?.(estado) ?? [], estados),
    );
    if (!intento.ok) {
      anotar('dibujo', `escena «${escena.id}»`, `No se puede recorrer: ${mensajeDe(intento.error)}`);
      continue;
    }
    const momentos = intento.valor;
    for (const { instante } of momentos) congelar(instante);
    momentos.forEach(revisarAcciones);
    for (const medio of ['pantalla', 'papel'] as const) {
      const bien = momentos.filter((momento) => revisarMomento(momento, medio));
      const dibujados = new Map<string, SuMomento>();
      for (const momento of bien) {
        const pintado = intentar(() => soloElEstado(momento, medio));
        if (!pintado.ok) {
          anotar(
            'dibujo',
            `${momento.lugar}, ${EN[medio]}`,
            `La vista falla si ese estado es el de partida: ${mensajeDe(pintado.error)}`,
          );
          continue;
        }
        const otro = dibujados.get(pintado.valor);
        dibujados.set(pintado.valor, otro ?? momento);
        const diferencia =
          otro === undefined ? null : enQueSeDiferencian(otro.instante.estado, momento.instante.estado);
        if (otro !== undefined && diferencia !== null) {
          anotar(
            'cambios',
            `${momento.lugar}, ${EN[medio]}`,
            `Se dibuja igual que ${otro.lugar}, y no es lo mismo: ${diferencia}`,
          );
        }
      }
    }
    const [partida] = momentos;
    if (partida === undefined) continue;
    const cerrada = intentar(() =>
      pintar({ ...propiedadesDe(partida, 'pantalla'), actuar: null, irA: null }),
    );
    if (!cerrada.ok) {
      anotar(
        'dibujo',
        `${partida.lugar}, con la pregunta sin contestar`,
        `La vista falla: ${mensajeDe(cerrada.error)}`,
      );
    }
    if (!ajustables.includes(escena.id)) continue;
    const configuracion = congelar(structuredClone(escena.configuracion));
    for (const ajuste of ajustes) {
      const lugar = `${`escena «${escena.id}»`}, ajuste «${ajuste.id}»`;
      const probados = intentar(() => {
        ajuste.disponible?.(configuracion);
        return configuracionesDe(ajuste, configuracion, (mensaje) => {
          anotar('ajustes', lugar, mensaje);
        });
      });
      if (!probados.ok) {
        anotar('ajustes', lugar, `Falla: ${mensajeDe(probados.error)}`);
        continue;
      }
      for (const { valor, configuracion: nueva } of probados.valor) {
        const { comparar: _, ...sola } = escena;
        const siguen = intentar(() =>
          momentosDe(motor, { ...sola, configuracion: nueva }, () => [], PASOS_POR_AJUSTE).slice(
            0,
            PASOS_POR_AJUSTE,
          ),
        );
        if (!siguen.ok) {
          anotar('ajustes', lugar, `Con «${valor}» la mesa falla: ${mensajeDe(siguen.error)}`);
          continue;
        }
        for (const momento of siguen.valor) {
          revisarMomento({ ...momento, lugar: `${lugar} en «${valor}», ${momento.lugar}` }, 'pantalla');
        }
      }
    }
  }
  return defectos;
}

/** Los defectos de una vista, o una lista vacía. */
export function revisarVista(
  { usar }: VistaRegistrada,
  opciones: OpcionesDeRevisionDeVista = {},
): readonly DefectoDeVista[] {
  return usar((mesa, dibujo) => revisar(mesa, dibujo, opciones));
}

/** Uno por línea, para que una prueba que falla diga qué ha visto. */
export const explicarVista = (defectos: readonly DefectoDeVista[]): string =>
  defectos.map(({ regla, donde, mensaje }) => `[${regla}] ${donde}: ${mensaje}`).join('\n');
