/**
 * El buscador de nombres: lo que contesta mientras el lector escribe.
 *
 * Cada cosa con nombre tiene varios campos: su título, sus otros nombres, los nombres de los términos que
 * explica y sus datos. La consulta se parte en palabras y cada una busca en el vocabulario del libro las que
 * pueden ser ella (`vocabulario.ts`). Los resultados se ordenan con tres reglas, en este orden:
 *
 *   1. Lo que se llama así gana a lo que lo menciona. Un campo que la consulta cubre entero («TLB» para
 *      «tlb») va antes que uno que además dice otras cosas («La TLB por dentro»).
 *   2. Entre lo que se llama así, primero lo que lleva también las palabras pequeñas que se han escrito
 *      («el muro de memoria» es el capítulo que se titula así antes que el término «muro de memoria»), y
 *      después lo que enseña: el término, el capítulo y el apartado que lo explican, las láminas y lo
 *      demás. Así el capítulo que explica un término va antes que los que solo lo usan.
 *   3. En lo demás gana quien coincide mejor (igual antes que empezado o con errata, el título antes que
 *      los datos) y, a igualdad, quien lleva también las palabras pequeñas y quien tiene el nombre más corto.
 *
 * Las palabras pequeñas («de», «la», «the») no hacen falta para encontrar algo, pero cuentan para ordenar.
 * La última sí hace falta: puede ser el principio de otra («to» camino de «Tomasulo»), y quien acaba de
 * escribir «asignación de » va a escribir lo que sigue. Si todo empata decide el orden alfabético del
 * elemento: el mismo libro da siempre la misma lista.
 */
import type { ClaseDeElemento } from '#dominio/conexiones/conexiones.ts';
import type { Coincidencia, Consulta, Fragmento, Hallazgo } from './buscador.ts';
import { leerConsulta } from './consulta.ts';
import type { ConsultaLeida } from './consulta.ts';
import { crearEncajador } from './encaje.ts';
import type { Encajador } from './encaje.ts';
import { escribirIndice, leerIndice } from './formato.ts';
import type { Indice } from './indice.ts';
import { CAMPOS, crearNombres } from './nombres.ts';
import type { Listas, Nombres } from './nombres.ts';
import type { Nombrado } from './nombrados.ts';
import { palabrasDe } from './texto.ts';
import { COMO_IGUAL, crearVocabulario } from './vocabulario.ts';

export interface Motor {
  /** De mejor a peor. Contesta en el acto: todo está ya en memoria. */
  readonly buscar: (consulta: Consulta) => readonly Hallazgo[];
}

type Campo = Exclude<Coincidencia, 'texto'>;

/** Cuánto vale coincidir en cada campo, en el orden de `CAMPOS`. */
const PESO_DE_CADA_CAMPO: Readonly<Record<Campo, number>> = {
  titulo: 1,
  'otro-nombre': 0.95,
  explica: 0.9,
  datos: 0.7,
};
const PESOS = Float64Array.from(CAMPOS, (campo) => PESO_DE_CADA_CAMPO[campo]);

/** Los datos no son un nombre: que coincidan no permite decir que algo «se llama así». */
const DATOS = CAMPOS.indexOf('datos');

/** Entre cosas que se llaman igual, primero lo que enseña y al final lo que se cita. */
const ORDEN_DE_CLASES: Readonly<Record<ClaseDeElemento, number>> = {
  termino: 0,
  capitulo: 1,
  seccion: 2,
  lamina: 3,
  laboratorio: 4,
  instrumento: 5,
  diseccion: 6,
  ecuacion: 7,
  secuencia: 8,
  pieza: 9,
  rayosx: 10,
  ejemplo: 11,
  medicion: 12,
  prediccion: 13,
  ejercicio: 14,
  mito: 15,
  hito: 16,
  hiperarista: 17,
  ruta: 18,
  carpeta: 19,
  recurso: 20,
};

/** Cuántas palabras de la consulta deciden qué entradas se miran: las que caben en un entero de 32 cifras. */
const PALABRAS_QUE_DECIDEN = 31;

interface Puntuacion {
  readonly entrada: number;
  /** 3, se llama así; 2, se llama así pero está a medio escribir o con erratas; 1, contiene todo lo buscado; 0, parte. */
  readonly nivel: number;
  /** Cuántas de las palabras que pueden faltar («de», «the») están en el campo elegido. */
  readonly vacias: number;
  readonly calidad: number;
  readonly cobertura: number;
  /** Si las palabras aparecen en el mismo orden que en la consulta. */
  readonly enOrden: boolean;
  /** El uso por el que sale: posición en `usos.valores`. */
  readonly uso: number;
}

/** En qué entradas está cada palabra. `palabrasDe` dice las de una entrada; las repetidas cuentan una vez. */
function invertir(
  entradas: number,
  formas: number,
  palabrasDeLaEntrada: (entrada: number) => Iterable<number>,
): Listas {
  const inicios = new Uint32Array(formas + 1);
  const ultima = new Int32Array(formas).fill(-1);
  const parejas: number[] = [];
  for (let entrada = 0; entrada < entradas; entrada += 1) {
    for (const forma of palabrasDeLaEntrada(entrada)) {
      if (ultima[forma] === entrada) continue;
      ultima[forma] = entrada;
      inicios[forma + 1] = (inicios[forma + 1] ?? 0) + 1;
      parejas.push(forma, entrada);
    }
  }
  for (let forma = 0; forma < formas; forma += 1)
    inicios[forma + 1] = (inicios[forma + 1] ?? 0) + (inicios[forma] ?? 0);
  const valores = new Uint32Array(parejas.length / 2);
  const libre = inicios.slice();
  for (let i = 0; i < parejas.length; i += 2) {
    const forma = parejas[i] ?? 0;
    const donde = libre[forma] ?? 0;
    valores[donde] = parejas[i + 1] ?? 0;
    libre[forma] = donde + 1;
  }
  return { valores, inicios };
}

const lista = ({ valores, inicios }: Listas, cual: number): Uint32Array =>
  valores.subarray(inicios[cual], inicios[cual + 1]);

/** Parte un texto en trozos que coinciden y trozos que no, para resaltarlo. */
function fragmentar(texto: string, cubiertas: ReadonlySet<number>): readonly Fragmento[] {
  const fragmentos: Fragmento[] = [];
  let desde = 0;
  palabrasDe(texto).forEach(({ inicio, fin }, posicion) => {
    if (!cubiertas.has(posicion)) return;
    if (inicio > desde) fragmentos.push({ texto: texto.slice(desde, inicio), coincide: false });
    fragmentos.push({ texto: texto.slice(inicio, fin), coincide: true });
    desde = fin;
  });
  if (desde < texto.length) fragmentos.push({ texto: texto.slice(desde), coincide: false });
  return fragmentos;
}

/** Entradas donde está cada palabra y entradas con un nombre que empieza por ella. */
function situar({ usos, campos, palabras, partes, vacias, formas }: Nombres, entradas: number) {
  const palabrasDelUso = function* (uso: number): Generator<number> {
    const texto = usos.valores[uso] ?? 0;
    for (let i = palabras.inicios[texto] ?? 0; i < (palabras.inicios[texto + 1] ?? 0); i += 1) {
      yield palabras.valores[i] ?? 0;
      yield* partes.get(i) ?? [];
    }
  };
  /** La primera palabra y, si es vacía, también la primera que no lo es: «La TLB» empieza por «la» y por «tlb». */
  const principios = function* (uso: number): Generator<number> {
    const texto = usos.valores[uso] ?? 0;
    for (const forma of lista(palabras, texto)) {
      yield forma;
      if (vacias[forma] === 0) return;
    }
  };
  const recorrer = (deCadaUso: (uso: number) => Iterable<number>, admite: (uso: number) => boolean) =>
    function* (entrada: number): Generator<number> {
      for (let uso = usos.inicios[entrada] ?? 0; uso < (usos.inicios[entrada + 1] ?? 0); uso += 1)
        if (admite(uso)) yield* deCadaUso(uso);
    };
  return {
    apariciones: invertir(
      entradas,
      formas.length,
      recorrer(palabrasDelUso, () => true),
    ),
    inicios: invertir(
      entradas,
      formas.length,
      recorrer(principios, (uso) => campos[uso] !== DATOS),
    ),
  };
}

export function crearMotor(indice: Indice): Motor {
  const { filas } = indice;
  const nombres = crearNombres(indice);
  const { usos, campos, vacias, largos } = nombres;
  const vocabulario = crearVocabulario(nombres.formas);
  const { apariciones, inicios } = situar(nombres, filas.length);
  const ordenDeClase = Uint8Array.from(filas, ({ clase }) => ORDEN_DE_CLASES[clase]);
  const masUsos = filas.reduce(
    (mas, _, entrada) => Math.max(mas, (usos.inicios[entrada + 1] ?? 0) - (usos.inicios[entrada] ?? 0)),
    1,
  );
  /** Qué palabras de la consulta tiene cada entrada, una por cifra binaria. Se deja a cero después de usarla. */
  const marcas = new Uint32Array(filas.length);

  /** Las entradas que tienen todas esas palabras; si ninguna las tiene todas, las que tienen alguna. */
  function conTodas(palabras: readonly (readonly Uint32Array[])[]): readonly number[] {
    const tocadas: number[] = [];
    palabras.forEach((listas, cual) => {
      const suya = 1 << cual;
      for (const entradas of listas) {
        for (const entrada of entradas) {
          const marca = marcas[entrada] ?? 0;
          if (marca === 0) tocadas.push(entrada);
          marcas[entrada] = marca | suya;
        }
      }
    });
    const todas = 2 ** palabras.length - 1;
    const completas = tocadas.filter((entrada) => marcas[entrada] === todas);
    for (const entrada of tocadas) marcas[entrada] = 0;
    return completas.length > 0 ? completas : tocadas;
  }

  /**
   * Las entradas que vale la pena comparar con la consulta. Las eligen las palabras con significado y letras
   * bastantes. Con solo letras sueltas, son los nombres que empiezan así y la palabra exacta allí donde esté.
   */
  function candidatasDe({ buscadas, juntas }: ConsultaLeida): readonly number[] {
    const largas = buscadas.flatMap(({ requerida, corta }, cual) => (requerida && !corta ? [cual] : []));
    if (largas.length > 0) {
      return conTodas(
        largas.slice(0, PALABRAS_QUE_DECIDEN).map((cual) => {
          const buscada = buscadas[cual];
          if (buscada === undefined) return [];
          const { candidatas, partidas, abreviaturas } = buscada;
          return [
            ...candidatas.keys(),
            ...partidas.map(([primera]) => primera),
            ...abreviaturas.flatMap(({ resto }) => [...resto.keys()]),
            ...juntas
              .filter(({ primera }) => primera === cual || primera + 1 === cual)
              .flatMap((junta) => [...junta.candidatas.keys()]),
          ].map((forma) => lista(apariciones, forma));
        }),
      );
    }
    const listas = buscadas.flatMap(({ requerida, candidatas }) =>
      requerida
        ? [...candidatas].map(([forma, parecido]) =>
            lista(parecido >= COMO_IGUAL && vacias[forma] === 0 ? apariciones : inicios, forma),
          )
        : [],
    );
    return conTodas([listas]);
  }

  /** Compara una entrada con la consulta por todos sus nombres. `null` si no coincide en nada. */
  function puntuar(
    entrada: number,
    encajador: Encajador,
    requeridas: readonly number[],
    opcionales: readonly number[],
  ): Puntuacion | null {
    const primero = usos.inicios[entrada] ?? 0;
    const cuantos = (usos.inicios[entrada + 1] ?? 0) - primero;
    const conAlgo: number[] = [];
    for (let fila = 0; fila < cuantos; fila += 1)
      if (encajador.encajar(usos.valores[primero + fila] ?? 0, fila)) conAlgo.push(fila);
    if (conAlgo.length === 0) return null;

    // Lo mejor que encuentra cada palabra buscada en cualquiera de los campos.
    let sumaDeMejores = 0;
    let completa = true;
    for (const buscada of requeridas) {
      let mejor = 0;
      for (const fila of conAlgo) {
        const valor = (PESOS[campos[primero + fila] ?? 0] ?? 0) * encajador.parecido(fila, buscada);
        if (valor > mejor) mejor = valor;
      }
      sumaDeMejores += mejor;
      if (mejor === 0) completa = false;
    }
    // Solo comparte las palabras pequeñas: «confirmación en grupo» no sale al buscar «en un rincón».
    if (sumaDeMejores === 0) return null;

    let elegida: Puntuacion | null = null;
    for (const fila of conAlgo) {
      const campo = campos[primero + fila] ?? 0;
      let suma = 0;
      let peor = 1;
      for (const buscada of requeridas) {
        const parecido = encajador.parecido(fila, buscada);
        suma += parecido;
        if (parecido < peor) peor = parecido;
      }
      const cobertura = encajador.cobertura(fila);
      const seLlamaAsi = campo !== DATOS && peor > 0 && cobertura === 1;
      const nivel = seLlamaAsi ? (peor >= COMO_IGUAL ? 3 : 2) : completa ? 1 : 0;
      const calidad = ((PESOS[campo] ?? 0) * suma) / requeridas.length;
      if (
        elegida === null ||
        nivel > elegida.nivel ||
        (nivel === elegida.nivel &&
          (calidad > elegida.calidad || (calidad === elegida.calidad && cobertura > elegida.cobertura)))
      ) {
        elegida = {
          entrada,
          nivel,
          vacias: opcionales.filter((buscada) => encajador.parecido(fila, buscada) > 0).length,
          calidad,
          cobertura,
          enOrden: vaEnOrden(encajador, fila, requeridas),
          uso: primero + fila,
        };
      }
    }
    if (elegida === null) return null;
    const { uso } = elegida;
    const estanTodas = requeridas.every((buscada) => encajador.parecido(uso - primero, buscada) > 0);
    return estanTodas ? elegida : { ...elegida, calidad: sumaDeMejores / requeridas.length };
  }

  function comparar(una: Puntuacion, otra: Puntuacion): number {
    const deClase = (ordenDeClase[una.entrada] ?? 0) - (ordenDeClase[otra.entrada] ?? 0);
    const deVacias = otra.vacias - una.vacias;
    const largoDe = ({ entrada }: Puntuacion): number => largos[filas[entrada]?.titulo ?? 0] ?? 0;
    return (
      otra.nivel - una.nivel ||
      (una.nivel === 3 ? deVacias || deClase : 0) ||
      otra.calidad - una.calidad ||
      otra.cobertura - una.cobertura ||
      Number(otra.enOrden) - Number(una.enOrden) ||
      deVacias ||
      deClase ||
      largoDe(una) - largoDe(otra) ||
      (indice.elemento(una.entrada) < indice.elemento(otra.entrada) ? -1 : 1)
    );
  }

  return {
    buscar({ texto, clases, maximo }) {
      const consulta = leerConsulta(texto, vocabulario);
      if (consulta.buscadas.length === 0 || maximo <= 0) return [];
      const encajador = crearEncajador(consulta, nombres, masUsos);
      const requeridas = consulta.buscadas.flatMap(({ requerida }, cual) => (requerida ? [cual] : []));
      const opcionales = consulta.buscadas.flatMap(({ requerida }, cual) => (requerida ? [] : [cual]));
      const mejores: Puntuacion[] = [];
      for (const entrada of candidatasDe(consulta)) {
        const clase = filas[entrada]?.clase;
        if (clase === undefined || (clases.length > 0 && !clases.includes(clase))) continue;
        const puntuacion = puntuar(entrada, encajador, requeridas, opcionales);
        if (puntuacion !== null) colocar(mejores, puntuacion, maximo, comparar);
      }
      const hayCompletas = (mejores[0]?.nivel ?? 0) > 0;
      return mejores
        .filter(({ nivel }) => nivel > 0 || !hayCompletas)
        .map(({ entrada, uso }): Hallazgo => {
          const suyo = usos.valores[uso] ?? 0;
          encajador.encajar(suyo, 0);
          return {
            elemento: indice.elemento(entrada),
            titulo: indice.texto(filas[entrada]?.titulo ?? 0),
            contexto: indice.contexto(entrada),
            coincidencia: CAMPOS[campos[uso] ?? 0] ?? 'datos',
            extracto: fragmentar(indice.texto(suyo), encajador.cubiertas(0)),
          };
        });
    },
  };
}

function vaEnOrden(encajador: Encajador, fila: number, requeridas: readonly number[]): boolean {
  let anterior = -1;
  for (const buscada of requeridas) {
    const posicion = encajador.posicion(fila, buscada);
    if (posicion === -1) continue;
    if (posicion < anterior) return false;
    anterior = posicion;
  }
  return true;
}

/** Pone algo en su sitio de una lista ordenada que nunca pasa de `maximo`. */
function colocar<Cosa>(
  ordenadas: Cosa[],
  nueva: Cosa,
  maximo: number,
  comparar: (una: Cosa, otra: Cosa) => number,
): void {
  const ultima = ordenadas.at(-1);
  if (ordenadas.length >= maximo && ultima !== undefined && comparar(nueva, ultima) > 0) return;
  let bajo = 0;
  let alto = ordenadas.length;
  while (bajo < alto) {
    const medio = (bajo + alto) >> 1;
    const otra = ordenadas[medio];
    if (otra !== undefined && comparar(otra, nueva) < 0) bajo = medio + 1;
    else alto = medio;
  }
  ordenadas.splice(bajo, 0, nueva);
  if (ordenadas.length > maximo) ordenadas.pop();
}

/** Prepara el motor directamente con un libro, sin que el índice viaje. */
export function prepararMotor(nombrados: readonly Nombrado[]): Motor {
  return crearMotor(leerIndice(escribirIndice(nombrados)));
}
