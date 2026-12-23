/**
 * La actividad que separa lo que forma parte del tipo de lo que no: se quita una pieza del texto, se vuelve
 * a analizar y se comparan los dos tipos. No hay ninguna lista escrita de qué entra y qué no.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { nombreDe } from '../comun/analizador.ts';
import type { Declarador, Especificador, IdNodo, Nodo } from '../comun/arbol.ts';
import { escribirTipo, mismoTipo } from '../comun/tipos.ts';
import type { Tipo } from '../comun/tipos.ts';
import { estudiar, ultimoNombre } from './estudio.ts';
import type { Estudio } from './estudio.ts';
import { codigo, noProcede } from './modelo.ts';
import type { Maquina, Quitando } from './modelo.ts';

/** Una pieza que se puede quitar sin que la declaración deje de serlo. */
export interface Quitable {
  readonly id: IdPieza;
  readonly que: string;
  readonly desde: number;
  readonly hasta: number;
  /** El texto sin ella. */
  readonly sin: string;
  readonly tipoSin: Tipo | null;
  readonly cambia: boolean;
}

export function tipoDelTexto(estudio: Estudio): Tipo | null {
  return ultimoNombre(estudio)?.declarado.lectura.tipo ?? null;
}

/** El texto sin un trozo, y sin el espacio que lo separaba de lo de al lado. */
function sinTramo(texto: string, { desde, hasta }: Pick<Quitable, 'desde' | 'hasta'>): string {
  const antes = texto.slice(0, desde);
  const despues = /(?:^|[\s(])$/u.test(antes) ? texto.slice(hasta).trimStart() : texto.slice(hasta);
  return /^\s*[,);]/u.test(despues) ? `${antes.trimEnd()}${despues.trimStart()}` : `${antes}${despues}`;
}

const quitables = new WeakMap<Estudio, readonly Quitable[]>();

/** Las piezas que se pueden quitar, en el orden del texto. */
export function piezasQuitables(estudio: Estudio): readonly Quitable[] {
  const guardadas = quitables.get(estudio);
  if (guardadas !== undefined) return guardadas;
  const { texto, lenguaje } = estudio.analisis;
  const original = tipoDelTexto(estudio);
  const hechas = tramosQuitables(estudio)
    .sort((uno, otro) => uno.desde - otro.desde)
    .flatMap((tramo, posicion): Quitable[] => {
      const sin = sinTramo(texto, tramo);
      const otro = estudiar(sin, lenguaje);
      const tipoSin = otro.errores.length > 0 ? null : tipoDelTexto(otro);
      if (original === null || tipoSin === null) return [];
      return [{ id: `pieza-${posicion + 1}`, ...tramo, sin, tipoSin, cambia: !mismoTipo(original, tipoSin) }];
    })
    .map((pieza, posicion) => ({ ...pieza, id: `pieza-${posicion + 1}` }));
  quitables.set(estudio, hechas);
  return hechas;
}

type Tramo = Pick<Quitable, 'que' | 'desde' | 'hasta'>;

function tramosQuitables(estudio: Estudio): Tramo[] {
  const { analisis } = estudio;
  const nombre = ultimoNombre(estudio);
  const sentencia = nombre === null ? undefined : analisis.nodos[nombre.declarado.sentencia];
  if (nombre === null || sentencia?.regla !== 'sentencia') return [];
  if (sentencia.clase === 'alias') {
    const { especificadores, declarador } = sentencia.tipo;
    return [...especificadores.flatMap(especificadorQuitable), ...delDeclarador(estudio, declarador, false)];
  }
  if (sentencia.clase !== 'declaracion') return [];
  const completo = sentencia.declaradores.find(({ id }) => id === nombre.declarado.nodo);
  if (completo === undefined) return [];
  const propias = sentencia.especificadores.flatMap(especificadorQuitable);
  return [...propias, ...delDeclarador(estudio, completo.declarador, false)];
}

function especificadorQuitable(uno: Especificador): Tramo[] {
  const { desde, hasta } = uno;
  if (uno.clase === 'almacenamiento' || uno.clase === 'suelto')
    return [{ que: `La palabra ${codigo(uno.palabra)}`, desde, hasta }];
  if (uno.clase === 'atributo') return [{ que: `El atributo ${codigo(uno.texto)}`, desde, hasta }];
  if (uno.clase === 'calificador') return [{ que: `El ${codigo(uno.palabra)} del tipo base`, desde, hasta }];
  return [];
}

function delDeclarador(estudio: Estudio, declarador: Declarador, enParametro: boolean): Tramo[] {
  const { simbolos, texto } = estudio.analisis;
  const tramos: Tramo[] = [];
  /** Los calificadores van detrás del `*` y son símbolos del mismo nodo. */
  const calificadores = (nodo: Nodo, donde: string) => {
    for (const indice of nodo.simbolos) {
      const simbolo = simbolos[indice];
      if (
        simbolo?.clase === 'palabra' &&
        ['const', 'volatile', 'restrict', '_Atomic'].includes(simbolo.texto)
      ) {
        tramos.push({
          que: `El ${codigo(simbolo.texto)} ${donde}`,
          desde: simbolo.desde,
          hasta: simbolo.hasta,
        });
      }
    }
  };
  let actual = declarador;
  while (actual.forma !== 'nombre' && actual.forma !== 'hueco') {
    if (actual.forma === 'puntero' || actual.forma === 'miembro') calificadores(actual, 'de detrás del `*`');
    if (actual.forma === 'array' && actual.limite !== null && enParametro) {
      tramos.push({
        que: `El tamaño ${codigo(texto.slice(actual.limite.desde, actual.limite.hasta))} entre los corchetes`,
        ...sitio(actual.limite),
      });
    }
    if (actual.forma === 'funcion') {
      for (const [posicion, parametro] of actual.parametros.entries()) {
        const suyo = nombreDe(parametro.declarador)?.nombre;
        const cual = suyo === undefined ? `del parámetro ${posicion + 1}` : `del parámetro ${codigo(suyo)}`;
        tramos.push(
          ...parametro.especificadores.flatMap((uno) =>
            uno.clase === 'calificador' ? [{ que: `El ${codigo(uno.palabra)} ${cual}`, ...sitio(uno) }] : [],
          ),
        );
        tramos.push(...delDeclarador(estudio, parametro.declarador, true));
        if (parametro.porDefecto !== null) {
          const igual = parametro.simbolos
            .map((indice) => simbolos[indice])
            .find((uno) => uno?.texto === '=');
          tramos.push({
            que: `El valor por omisión ${codigo(texto.slice(parametro.porDefecto.desde, parametro.porDefecto.hasta))}`,
            desde: igual?.desde ?? parametro.porDefecto.desde,
            hasta: parametro.porDefecto.hasta,
          });
        }
      }
      calificadores(actual, 'que habla del objeto');
      if (actual.noexcept !== null) {
        const empieza = actual.simbolos
          .map((indice) => simbolos[indice])
          .find((uno) => uno?.texto === 'noexcept')?.desde;
        if (empieza !== undefined) {
          tramos.push({
            que: `El ${codigo(actual.noexcept.escrito)}`,
            desde: empieza,
            hasta: empieza + actual.noexcept.escrito.length,
          });
        }
      }
    }
    actual = actual.dentro;
  }
  if (enParametro && actual.forma === 'nombre')
    tramos.push({ que: `El nombre del parámetro ${codigo(actual.nombre)}`, ...sitio(actual) });
  return tramos;
}

const sitio = ({ desde, hasta }: { readonly desde: number; readonly hasta: number }) => ({ desde, hasta });

const estudioDe = ({ texto, lenguaje }: Quitando): Estudio => estudiar(texto, lenguaje);

const buscar = (estado: Quitando, id: IdNodo): Quitable | undefined =>
  piezasQuitables(estudioDe(estado)).find((una) => una.id === id);

const minuscula = (texto: string): string => `${texto.charAt(0).toLowerCase()}${texto.slice(1)}`;

function probar(estado: Quitando, id: IdPieza) {
  const pieza = buscar(estado, id);
  if (pieza === undefined)
    return noProcede('Esa pieza no se puede quitar: sin ella esto no sería una declaración.');
  if (estado.probadas.includes(id)) return noProcede('Esa pieza ya la has probado.');
  const { lenguaje } = estado;
  const queda = pieza.tipoSin === null ? '' : codigo(escribirTipo(pieza.tipoSin, '', { lenguaje }));
  return {
    procede: true,
    estado: { ...estado, probadas: [...estado.probadas, id] },
    texto: pieza.cambia
      ? `Sin ${minuscula(pieza.que)}, el tipo pasa a ser ${queda}. Forma parte de él.`
      : `Sin ${minuscula(pieza.que)}, el tipo sigue siendo ${queda}. Queda fuera.`,
    tocadas: [id, 'declaracion'],
  } as const;
}

export const quitando: Maquina<Quitando> = {
  aplicar: (estado, accion) => {
    const pendientes = piezasQuitables(estudioDe(estado)).filter(({ id }) => !estado.probadas.includes(id));
    const [primera] = pendientes;
    if (accion.tipo === 'elegir') return probar(estado, accion.pieza);
    if (accion.tipo !== 'seguir' && accion.tipo !== 'terminar')
      return noProcede('Aquí solo se quitan piezas de lo que ya está escrito.');
    if (primera === undefined) return noProcede('No queda ninguna pieza que quitar.');
    if (accion.tipo === 'seguir') return probar(estado, primera.id);
    const dentro = piezasQuitables(estudioDe(estado)).filter(({ cambia }) => cambia).length;
    const total = piezasQuitables(estudioDe(estado)).length;
    return {
      procede: true,
      estado: { ...estado, probadas: [...estado.probadas, ...pendientes.map(({ id }) => id)] },
      texto: `Probadas todas: de ${total} piezas, ${dentro === 1 ? 'una entra' : `${dentro} entran`} en el tipo.`,
      tocadas: ['declaracion', ...pendientes.map(({ id }) => id)],
    };
  },
  siguiente: (estado) => {
    const pieza = piezasQuitables(estudioDe(estado)).find(({ id }) => !estado.probadas.includes(id));
    return pieza === undefined ? null : { tipo: 'elegir', pieza: pieza.id };
  },
  describir: (accion, estado) => {
    if (accion.tipo === 'terminar') return 'Probar todas las que faltan';
    if (accion.tipo === 'seguir') return 'Quitar la pieza siguiente';
    if (accion.tipo !== 'elegir') return 'Escribir algo';
    const pieza = buscar(estado, accion.pieza);
    return pieza === undefined ? 'Quitar otra pieza' : `Quitar ${minuscula(pieza.que)}`;
  },
  piezas: () => ['declaracion', 'tipo'],
  examinar: (estado, id) => {
    const estudio = estudioDe(estado);
    const todas = piezasQuitables(estudio);
    if (id === 'declaracion') {
      return {
        id,
        padre: null,
        nombre: 'La declaración',
        valor: `${estado.probadas.length} de ${todas.length} piezas probadas`,
        explicacion: `En ${codigo(estado.texto.split('\n').at(-1) ?? '')} hay piezas que dicen de qué tipo es el nombre y otras que hablan de otra cosa.`,
        partes: todas.map((una) => una.id),
        relaciones: [
          {
            tipo: 'transforma',
            hacia: 'tipo',
            explicacion: 'De todo lo escrito, esto es lo que pasa al tipo.',
          },
        ],
      };
    }
    if (id === 'tipo') {
      const tipo = tipoDelTexto(estudio);
      return {
        id,
        padre: null,
        nombre: 'El tipo',
        valor: tipo === null ? 'Ninguno' : codigo(escribirTipo(tipo, '', { lenguaje: estado.lenguaje })),
        explicacion:
          'Lo que compara `std::is_same_v`, y lo que decide qué puntero puede guardar la dirección.',
        partes: [],
        relaciones: [],
      };
    }
    return unaPieza(estado, id);
  },
};

function unaPieza(estado: Quitando, id: IdPieza): PiezaViva | null {
  const pieza = buscar(estado, id);
  if (pieza === undefined) return null;
  const probada = estado.probadas.includes(id);
  const entra = probada && pieza.cambia;
  return {
    id,
    padre: 'declaracion',
    nombre: `${pieza.que} (pieza ${id.slice(6)})`,
    valor: probada ? (pieza.cambia ? 'Entra en el tipo' : 'Queda fuera del tipo') : 'Sin probar',
    explicacion: probada
      ? `Sin ella queda ${codigo(pieza.sin.split('\n').at(-1) ?? '')}, ${pieza.cambia ? 'que es de otro tipo' : 'que es del mismo tipo'}.`
      : 'Quítala y mira si el tipo cambia.',
    partes: [],
    relaciones: entra
      ? [
          {
            tipo: 'alimenta',
            matiz: 'forma-parte',
            hacia: 'tipo',
            explicacion: 'Sin ella, el tipo sería otro.',
          },
        ]
      : [],
  };
}
