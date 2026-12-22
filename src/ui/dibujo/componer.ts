/**
 * Compone un dibujo escrito con las primitivas: lo recorre, mide cada texto con la letra real, coloca
 * las llamadas y comprueba el conjunto. Devuelve la escena y la lista de problemas; una lámina con
 * problemas no se publica.
 *
 * Lo que se comprueba es lo que en una página impresa sería un error de imprenta: un rótulo que no cabe
 * en su pieza, dos rótulos que se pisan, un rótulo encima de otra pieza, una línea que tacha un rótulo,
 * algo que se sale del lienzo o de la pieza que lo contiene, dos piezas hermanas montadas.
 */
import { Children, Fragment, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ampliar, contiene, envolvente, segmentoCruzaCaja, seSolapan } from '#dominio/anatomia/geometria.ts';
import type { Caja, Punto } from '#dominio/anatomia/geometria.ts';
import { colocarLlamada, problemasDeRotulos } from '#dominio/anatomia/rotulos.ts';
import type { Punta } from '#dominio/anatomia/trazado.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { CategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';
import type { ElementoDeEscena, Escena, Letra, RotuloEnEscena, TrazoEnEscena } from './escena.ts';
import { alturasDe, caracteresSinLetra, medirTexto } from './letra/tipografias.ts';
import {
  Bloque,
  Bus,
  Capa,
  Celdas,
  Corte,
  Cota,
  Flecha,
  Grupo,
  Lienzo,
  Llave,
  Lupa,
  Rotulo,
} from './primitivas.tsx';
import type {
  PropsBloque,
  PropsBus,
  PropsCapa,
  PropsCeldas,
  PropsCorte,
  PropsCota,
  PropsFlecha,
  PropsGrupo,
  PropsLienzo,
  PropsLlave,
  PropsLupa,
  PropsRotulo,
} from './primitivas.tsx';

export interface OpcionesDeComposicion {
  /** Número de cada pieza en la leyenda: va delante de su nombre en el dibujo. */
  readonly numeros?: ReadonlyMap<IdPieza, number>;
}

export interface Composicion {
  readonly escena: Escena;
  readonly problemas: readonly string[];
}

/** Cuerpo del nombre de una pieza según lo honda que esté: las grandes se leen de lejos. */
export function cuerpoPorNivel(nivel: number): number {
  if (nivel <= 1) return 20;
  if (nivel === 2) return 15;
  if (nivel === 3) return 13;
  return 12;
}

const PESO_DE_NOMBRE = 600;
const PESO_DE_NOTA = 400;
const CUERPO_DE_NOTA = 12;
/** Distancia mínima entre dos rótulos, en unidades del lienzo. */
const AIRE = 2;

// — Estado del recorrido ———————————————————————————————————————————————————————————————

interface FormaRegistrada {
  readonly numero: number;
  readonly caja: Caja;
  /** Formas que la contienen, de la más cercana a la más lejana. */
  readonly linaje: readonly number[];
  readonly nombre: string;
  /** Las celdas de una misma rejilla se tocan por construcción: no se comparan entre sí. */
  readonly rejilla: number | null;
}

interface Contexto {
  /** Origen de las coordenadas locales en el lienzo, y tamaño de una unidad local. */
  readonly dx: number;
  readonly dy: number;
  readonly escala: number;
  /** Pieza dibujada más cercana que envuelve lo que se dibuja. */
  readonly pieza: IdPieza | null;
  readonly nivel: number;
  readonly contenedor: FormaRegistrada | null;
  /** Para los mensajes: dónde está lo que falla. */
  readonly donde: string;
}

interface RotuloRegistrado {
  readonly rotulo: RotuloEnEscena;
  /** Formas sobre las que puede ir: la suya y sus contenedoras. */
  readonly permitidas: ReadonlySet<number>;
}

interface TrazoRegistrado {
  readonly puntos: readonly Punto[];
  readonly propios: ReadonlySet<RotuloEnEscena>;
  readonly nombre: string;
}

interface LlamadaPendiente {
  readonly destino: ElementoDeEscena[];
  readonly forma: FormaRegistrada;
  readonly medido: Medido;
  readonly datos: DatosDeRotulo;
  readonly escala: number;
  readonly nombre: string;
}

class Taller {
  readonly problemas: string[] = [];
  readonly formas: FormaRegistrada[] = [];
  readonly rotulos: RotuloRegistrado[] = [];
  readonly trazos: TrazoRegistrado[] = [];
  readonly llamadas: LlamadaPendiente[] = [];
  readonly hermanas = new Map<number, FormaRegistrada[]>();
  rejillas = 0;
  readonly lienzo: Caja;
  readonly numeros: ReadonlyMap<IdPieza, number>;

  constructor(lienzo: Caja, numeros: ReadonlyMap<IdPieza, number>) {
    this.lienzo = lienzo;
    this.numeros = numeros;
  }

  forma(caja: Caja, contexto: Contexto, nombre: string, rejilla: number | null = null): FormaRegistrada {
    const { contenedor } = contexto;
    const linaje = contenedor === null ? [] : [contenedor.numero, ...contenedor.linaje];
    const registrada: FormaRegistrada = { numero: this.formas.length, caja, linaje, nombre, rejilla };
    this.formas.push(registrada);
    const clave = contenedor?.numero ?? -1;
    this.hermanas.set(clave, [...(this.hermanas.get(clave) ?? []), registrada]);
    if (!contiene(this.lienzo, caja)) this.problemas.push(`${conMayuscula(nombre)} se sale del lienzo`);
    if (contenedor !== null && !contiene(contenedor.caja, caja)) {
      this.problemas.push(`${conMayuscula(nombre)} se sale ${de(contenedor.nombre)}`);
    }
    return registrada;
  }

  rotulo(rotulo: RotuloEnEscena, contexto: Contexto, propias: readonly number[] = []): void {
    const { contenedor } = contexto;
    const delContenedor = contenedor === null ? [] : [contenedor.numero, ...contenedor.linaje];
    this.rotulos.push({ rotulo, permitidas: new Set([...propias, ...delContenedor]) });
  }
}

const textoDe = (rotulo: RotuloEnEscena): string => rotulo.renglones.map((r) => r.texto).join(' ');
const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;
/** «de el lienzo» se dice «del lienzo». */
const de = (nombre: string): string => (nombre.startsWith('el ') ? `del ${nombre.slice(3)}` : `de ${nombre}`);

// — Texto ——————————————————————————————————————————————————————————————————————————————

interface Medido {
  readonly renglones: readonly { readonly texto: string; readonly ancho: number }[];
  readonly ancho: number;
  readonly alto: number;
  /** Del borde superior de la caja a la primera línea base. */
  readonly subida: number;
  /** De una línea base a la siguiente. */
  readonly paso: number;
}

interface EstiloDeTexto {
  readonly letra: Letra;
  readonly peso: number;
  readonly cuerpo: number;
}

/** Mide un texto, partiéndolo en renglones por los espacios si pasa de `anchoMaximo`. */
function medir(
  texto: string,
  { letra, peso, cuerpo }: EstiloDeTexto,
  anchoMaximo: number,
  taller: Taller,
  donde: string,
): Medido | null {
  const limpio = texto.normalize('NFC');
  const faltan = caracteresSinLetra(limpio.replaceAll('\n', ''), { letra, peso });
  if (faltan.length > 0) {
    taller.problemas.push(
      `En ${donde}, la letra «${letra}» no tiene ${faltan.map((c) => `«${c}»`).join(', ')}`,
    );
    return null;
  }
  const anchoDe = (linea: string): number => medirTexto(linea, { letra, peso }, cuerpo);
  const renglones: { texto: string; ancho: number }[] = [];
  for (const parrafo of limpio.split('\n')) {
    let actual = '';
    for (const palabra of parrafo.split(' ')) {
      const probado = actual === '' ? palabra : `${actual} ${palabra}`;
      if (actual !== '' && anchoDe(probado) > anchoMaximo) {
        renglones.push({ texto: actual, ancho: anchoDe(actual) });
        actual = palabra;
      } else actual = probado;
    }
    renglones.push({ texto: actual, ancho: anchoDe(actual) });
  }
  const { ascendente, descendente } = alturasDe({ letra, peso });
  const paso = (ascendente + descendente) * cuerpo;
  return {
    renglones,
    ancho: Math.max(...renglones.map((r) => r.ancho)),
    alto: paso * renglones.length,
    subida: ascendente * cuerpo,
    paso,
  };
}

/**
 * Globo con el número de la leyenda, delante del nombre, como en los planos. Las cifras van al mismo
 * cuerpo que el nombre: si el nombre se lee, el número también. El globo es tan alto como el renglón.
 */
export function medidasDeMarca(
  numero: number,
  cuerpo: number,
): { readonly ancho: number; readonly alto: number; readonly hueco: number } {
  const estilo = { letra: 'interfaz', peso: PESO_DE_NOMBRE } as const;
  const digitos = medirTexto(String(numero), estilo, cuerpo);
  const { ascendente, descendente } = alturasDe(estilo);
  const alto = (ascendente + descendente) * cuerpo;
  return { ancho: Math.max(alto, digitos + cuerpo * 0.5), alto, hueco: cuerpo * 0.35 };
}

interface DatosDeRotulo extends EstiloDeTexto {
  readonly sangria: number;
  readonly para: IdPieza | null;
  readonly numero: number | null;
  readonly clase: RotuloEnEscena['clase'];
  readonly ancla: RotuloEnEscena['ancla'];
}

/**
 * Rótulo cuya caja empieza en `origen` (coordenadas del lienzo). Las medidas y el cuerpo de `datos` son
 * locales: se multiplican por `escala`.
 */
function rotuloEn(medido: Medido, datos: DatosDeRotulo, origen: Punto, escala: number): RotuloEnEscena {
  const desplazamiento =
    datos.ancla === 'middle' ? medido.ancho / 2 : datos.ancla === 'end' ? medido.ancho : 0;
  return {
    tipo: 'rotulo',
    para: datos.para,
    letra: datos.letra,
    peso: datos.peso,
    cuerpo: datos.cuerpo * escala,
    renglones: medido.renglones.map((renglon, i) => ({
      texto: renglon.texto,
      x: origen.x + escala * (datos.sangria + desplazamiento),
      base: origen.y + escala * (medido.subida + i * medido.paso),
      ancho: escala * renglon.ancho,
    })),
    ancla: datos.ancla,
    caja: {
      x: origen.x,
      y: origen.y,
      ancho: escala * (datos.sangria + medido.ancho),
      alto: escala * medido.alto,
    },
    numero: datos.numero,
    llamada: null,
    clase: datos.clase,
  };
}

const nota = (cuerpo = CUERPO_DE_NOTA, peso = PESO_DE_NOTA): DatosDeRotulo => ({
  sangria: 0,
  letra: 'interfaz',
  peso,
  cuerpo,
  para: null,
  numero: null,
  clase: 'nota',
  ancla: 'start',
});

// — Recorrido ——————————————————————————————————————————————————————————————————————————

function esFuncionDeDibujo(tipo: unknown): tipo is (props: unknown) => ReactNode {
  if (typeof tipo !== 'function') return false;
  const prototipo: unknown = tipo.prototype;
  return !(typeof prototipo === 'object' && prototipo !== null && 'isReactComponent' in prototipo);
}

function es<P>(elemento: ReactElement, primitiva: (props: P) => never): elemento is ReactElement<P> {
  return elemento.type === primitiva;
}

function esFragmento(elemento: ReactElement): elemento is ReactElement<{ readonly children?: ReactNode }> {
  return elemento.type === Fragment;
}

const aLienzo = (contexto: Contexto, x: number, y: number): Punto => ({
  x: contexto.dx + contexto.escala * x,
  y: contexto.dy + contexto.escala * y,
});

const cajaEnLienzo = (contexto: Contexto, x: number, y: number, ancho: number, alto: number): Caja => ({
  ...aLienzo(contexto, x, y),
  ancho: contexto.escala * ancho,
  alto: contexto.escala * alto,
});

function recorrer(nodo: ReactNode, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  Children.forEach(nodo, (hijo) => {
    if (hijo === null || hijo === undefined || typeof hijo === 'boolean') return;
    if (!isValidElement(hijo)) {
      taller.problemas.push(
        `En ${contexto.donde} hay texto suelto: los textos van en <Rotulo> o en un rótulo`,
      );
      return;
    }
    if (esFragmento(hijo)) recorrer(hijo.props.children, contexto, taller, salida);
    else if (es<PropsBloque>(hijo, Bloque)) bloque(hijo.props, contexto, taller, salida);
    else if (es<PropsGrupo>(hijo, Grupo)) grupo(hijo.props, contexto, taller, salida);
    else if (es<PropsCeldas>(hijo, Celdas)) celdas(hijo.props, contexto, taller, salida);
    else if (es<PropsRotulo>(hijo, Rotulo)) rotuloLibre(hijo.props, contexto, taller, salida);
    else if (es<PropsFlecha>(hijo, Flecha)) flecha(hijo.props, contexto, taller, salida);
    else if (es<PropsBus>(hijo, Bus)) bus(hijo.props, contexto, taller, salida);
    else if (es<PropsCota>(hijo, Cota)) cota(hijo.props, contexto, taller, salida);
    else if (es<PropsLlave>(hijo, Llave)) llave(hijo.props, contexto, taller, salida);
    else if (es<PropsLupa>(hijo, Lupa)) lupa(hijo.props, contexto, taller, salida);
    else if (es<PropsCorte>(hijo, Corte)) corte(hijo.props, contexto, taller, salida);
    else if (es<PropsCapa>(hijo, Capa)) capa(hijo.props, contexto, taller, salida);
    else if (es<PropsLienzo>(hijo, Lienzo)) taller.problemas.push(`Hay un <Lienzo> en ${contexto.donde}`);
    else if (esFuncionDeDibujo(hijo.type)) recorrer(hijo.type(hijo.props), contexto, taller, salida);
    else
      taller.problemas.push(
        `<${String(hijo.type)}> no es una primitiva del juego de dibujo (en ${contexto.donde})`,
      );
  });
}

// — Bloques, grupos y celdas ———————————————————————————————————————————————————————————

function nombreDe(props: { readonly pieza?: IdPieza; readonly rotulo?: string }, contexto: Contexto): string {
  if (props.pieza !== undefined) return `«${props.pieza}»`;
  if (props.rotulo !== undefined) return `el bloque «${props.rotulo}»`;
  return `un bloque en ${contexto.donde}`;
}

function bloque(props: PropsBloque, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  const nombre = nombreDe(props, contexto);
  if (!(props.ancho > 0 && props.alto > 0)) {
    taller.problemas.push(`${nombre} no tiene superficie (${props.ancho} × ${props.alto})`);
    return;
  }
  const caja = cajaEnLienzo(contexto, props.x, props.y, props.ancho, props.alto);
  const forma = taller.forma(caja, contexto, nombre);
  const nivel = props.pieza === undefined ? contexto.nivel : contexto.nivel + 1;
  const destino: ElementoDeEscena[] = props.pieza === undefined ? salida : [];
  destino.push({
    tipo: 'forma',
    forma: props.forma ?? 'rectangulo',
    caja,
    esquinas: (props.esquinas ?? 0) * contexto.escala,
    trama: props.trama ?? 'lisa',
    linea: props.linea ?? 'implementacion',
    dePieza: props.pieza !== undefined,
  });
  const interior: Contexto = {
    dx: caja.x,
    dy: caja.y,
    escala: contexto.escala,
    pieza: props.pieza ?? contexto.pieza,
    nivel,
    contenedor: forma,
    donde: nombre,
  };
  rotuloDeBloque(props, forma, interior, taller, destino);
  recorrer(props.children, interior, taller, destino);
  if (props.pieza !== undefined) {
    salida.push({
      tipo: 'pieza',
      id: props.pieza,
      dentroDe: contexto.pieza,
      nivel,
      caja,
      escala: contexto.escala,
      hijos: destino,
    });
  }
}

function rotuloDeBloque(
  props: PropsBloque,
  forma: FormaRegistrada,
  interior: Contexto,
  taller: Taller,
  destino: ElementoDeEscena[],
): void {
  if (props.rotulo === undefined) return;
  const cuerpo = props.cuerpo ?? cuerpoPorNivel(interior.nivel);
  const numero = props.pieza === undefined ? null : (taller.numeros.get(props.pieza) ?? null);
  const marca = numero === null ? null : medidasDeMarca(numero, cuerpo);
  const sangria = marca === null ? 0 : marca.ancho + marca.hueco;
  const relleno = Math.max(4, cuerpo * 0.45);
  const libre = { ancho: props.ancho - 2 * relleno, alto: props.alto - 2 * relleno };
  const enLlamada = props.llamada === true;
  const estilo = { letra: 'interfaz', peso: PESO_DE_NOMBRE, cuerpo } as const;
  const nombre = medir(
    props.rotulo,
    estilo,
    enLlamada ? Infinity : libre.ancho - sangria,
    taller,
    interior.donde,
  );
  if (nombre === null) return;
  const datos: DatosDeRotulo = {
    ...estilo,
    sangria,
    para: props.pieza ?? null,
    numero,
    clase: 'nombre',
    ancla: 'start',
  };

  if (enLlamada) {
    if (props.detalle !== undefined) {
      taller.problemas.push(
        `${conMayuscula(interior.donde)} va en llamada y lleva detalle: el detalle solo cabe dentro de la pieza`,
      );
      return;
    }
    taller.llamadas.push({
      destino,
      forma,
      medido: nombre,
      datos,
      escala: interior.escala,
      nombre: interior.donde,
    });
    return;
  }

  const cuerpoDetalle = Math.max(11, Math.round(cuerpo * 0.8));
  const detalle =
    props.detalle === undefined
      ? null
      : medir(
          props.detalle,
          { letra: 'interfaz', peso: PESO_DE_NOTA, cuerpo: cuerpoDetalle },
          libre.ancho - sangria,
          taller,
          interior.donde,
        );
  const separacion = cuerpo * 0.2;
  const ancho = sangria + Math.max(nombre.ancho, detalle?.ancho ?? 0);
  const alto = nombre.alto + (detalle === null ? 0 : separacion + detalle.alto);
  if (ancho > libre.ancho || alto > libre.alto) {
    const falta = Math.max(ancho - libre.ancho, alto - libre.alto);
    taller.problemas.push(
      `El nombre ${de(interior.donde)} no cabe: faltan ${falta.toFixed(1)} unidades. Agranda la pieza, acorta el nombre o sácalo en llamada`,
    );
    return;
  }
  const x = props.alinear === 'centro' ? (props.ancho - ancho) / 2 : relleno;
  const y = props.alinear === 'centro' ? (props.alto - alto) / 2 : relleno;
  const principal = rotuloEn(nombre, datos, aLienzo(interior, x, y), interior.escala);
  destino.push(principal);
  taller.rotulo(principal, interior);
  if (detalle !== null) {
    const segundo = rotuloEn(
      detalle,
      { ...datos, peso: PESO_DE_NOTA, cuerpo: cuerpoDetalle, numero: null, clase: 'detalle' },
      aLienzo(interior, x, y + nombre.alto + separacion),
      interior.escala,
    );
    destino.push(segundo);
    taller.rotulo(segundo, interior);
  }
}

function grupo(props: PropsGrupo, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  const escala = props.escala ?? 1;
  if (!(escala > 0)) {
    taller.problemas.push(`Un grupo en ${contexto.donde} tiene escala ${escala}`);
    return;
  }
  const origen = aLienzo(contexto, props.x ?? 0, props.y ?? 0);
  const destino: ElementoDeEscena[] = props.pieza === undefined ? salida : [];
  const nivel = props.pieza === undefined ? contexto.nivel : contexto.nivel + 1;
  const interior: Contexto = {
    ...contexto,
    dx: origen.x,
    dy: origen.y,
    escala: contexto.escala * escala,
    pieza: props.pieza ?? contexto.pieza,
    nivel,
    donde: props.pieza === undefined ? contexto.donde : `«${props.pieza}»`,
  };
  recorrer(props.children, interior, taller, destino);
  if (props.pieza === undefined) return;
  const caja = envolvente(cajasDe(destino));
  if (caja === null) {
    taller.problemas.push(`La pieza «${props.pieza}» es un grupo vacío`);
    return;
  }
  salida.push({
    tipo: 'pieza',
    id: props.pieza,
    dentroDe: contexto.pieza,
    nivel,
    caja,
    escala: interior.escala,
    hijos: destino,
  });
}

/** Cajas de lo que ocupa sitio. */
function cajasDe(elementos: readonly ElementoDeEscena[]): readonly Caja[] {
  return elementos.flatMap((elemento): readonly Caja[] => {
    switch (elemento.tipo) {
      case 'forma':
      case 'rotulo':
      case 'pieza':
        return [elemento.caja];
      case 'trazo': {
        const caja = envolvente(elemento.puntos.map((p) => ({ ...p, ancho: 0, alto: 0 })));
        return caja === null ? [] : [caja];
      }
      case 'curva':
        return [];
      case 'capa':
        return cajasDe(elemento.hijos);
    }
  });
}

function celdas(props: PropsCeldas, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  const { filas, columnas, ancho, alto } = props;
  if (!(filas >= 1 && columnas >= 1 && ancho > 0 && alto > 0)) {
    taller.problemas.push(`Unas celdas en ${contexto.donde} no tienen filas, columnas o medidas`);
    return;
  }
  const total = cajaEnLienzo(contexto, props.x, props.y, columnas * ancho, filas * alto);
  const nivel = props.pieza === undefined ? contexto.nivel : contexto.nivel + 1;
  const destino: ElementoDeEscena[] = props.pieza === undefined ? salida : [];
  let contenedor = contexto.contenedor;
  if (props.pieza !== undefined) {
    contenedor = taller.forma(total, contexto, `«${props.pieza}»`);
    destino.push({
      tipo: 'forma',
      forma: 'rectangulo',
      caja: total,
      esquinas: 0,
      trama: 'lisa',
      linea: 'ninguna',
      dePieza: true,
    });
  }
  const interior: Contexto = {
    ...contexto,
    pieza: props.pieza ?? contexto.pieza,
    nivel,
    contenedor,
    donde: props.pieza === undefined ? contexto.donde : `«${props.pieza}»`,
  };
  const rejilla = taller.rejillas;
  taller.rejillas += 1;
  const cuerpo = props.cuerpo ?? Math.min(13, alto * 0.62);
  for (let fila = 0; fila < filas; fila += 1) {
    for (let columna = 0; columna < columnas; columna += 1) {
      const x = props.x + columna * ancho;
      const y = props.y + fila * alto;
      const caja = cajaEnLienzo(contexto, x, y, ancho, alto);
      const id = props.piezaDe?.(fila, columna) ?? null;
      const nombre = id === null ? `la celda (${fila}, ${columna}) ${de(interior.donde)}` : `«${id}»`;
      const forma = taller.forma(caja, interior, nombre, rejilla);
      const propio: ElementoDeEscena[] = id === null ? destino : [];
      propio.push({
        tipo: 'forma',
        forma: 'rectangulo',
        caja,
        esquinas: 0,
        trama: props.trama?.(fila, columna) ?? 'lisa',
        linea: props.linea ?? 'implementacion',
        dePieza: id !== null,
      });
      const texto = props.texto?.(fila, columna) ?? null;
      const medido =
        texto === null
          ? null
          : medir(texto, { letra: 'codigo', peso: 400, cuerpo }, Infinity, taller, nombre);
      if (texto !== null && medido !== null) {
        if (medido.ancho > ancho - 2 || medido.alto > alto) {
          taller.problemas.push(`El texto «${texto}» no cabe en ${nombre}`);
        } else {
          const rotulo = rotuloEn(
            medido,
            {
              sangria: 0,
              letra: 'codigo',
              peso: 400,
              cuerpo,
              para: id,
              numero: null,
              clase: 'celda',
              ancla: 'middle',
            },
            aLienzo(contexto, x + (ancho - medido.ancho) / 2, y + (alto - medido.alto) / 2),
            contexto.escala,
          );
          propio.push(rotulo);
          taller.rotulo(rotulo, interior, [forma.numero]);
        }
      }
      if (id !== null) {
        destino.push({
          tipo: 'pieza',
          id,
          dentroDe: interior.pieza,
          nivel: nivel + 1,
          caja,
          escala: contexto.escala,
          hijos: propio,
        });
      }
    }
  }
  if (props.pieza !== undefined) {
    salida.push({
      tipo: 'pieza',
      id: props.pieza,
      dentroDe: contexto.pieza,
      nivel,
      caja: total,
      escala: contexto.escala,
      hijos: destino,
    });
  }
}

// — Textos libres y trazos —————————————————————————————————————————————————————————————

function rotuloLibre(
  props: PropsRotulo,
  contexto: Contexto,
  taller: Taller,
  salida: ElementoDeEscena[],
): void {
  const estilo = {
    letra: props.letra ?? 'interfaz',
    peso: props.peso ?? PESO_DE_NOTA,
    cuerpo: props.cuerpo ?? CUERPO_DE_NOTA,
  };
  const medido = medir(props.texto, estilo, props.anchoMaximo ?? Infinity, taller, contexto.donde);
  if (medido === null) return;
  const ancla = props.ancla === 'medio' ? 'middle' : props.ancla === 'fin' ? 'end' : 'start';
  const izquierda = props.x - (ancla === 'middle' ? medido.ancho / 2 : ancla === 'end' ? medido.ancho : 0);
  const rotulo = rotuloEn(
    medido,
    { ...estilo, sangria: 0, para: props.para ?? null, numero: null, clase: 'nota', ancla },
    aLienzo(contexto, izquierda, props.y - medido.subida),
    contexto.escala,
  );
  salida.push(rotulo);
  taller.rotulo(rotulo, contexto);
}

const largoDe = (a: Punto, b: Punto): number => Math.hypot(b.x - a.x, b.y - a.y);

/** Texto pegado al tramo más largo de un trazo: encima si es horizontal, a la derecha si no. */
function rotuloDeTrazo(
  texto: string,
  puntos: readonly Punto[],
  contexto: Contexto,
  taller: Taller,
  clase: RotuloEnEscena['clase'],
): RotuloEnEscena | null {
  const datos = { ...nota(), clase };
  const medido = medir(texto, datos, Infinity, taller, contexto.donde);
  if (medido === null) return null;
  const tramos = puntos.slice(1).map((b, i) => [puntos[i] ?? b, b] as const);
  const masLargo = [...tramos].sort(([p, q], [r, s]) => largoDe(r, s) - largoDe(p, q))[0];
  if (masLargo === undefined) return null;
  const [a, b] = masLargo;
  const medio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const horizontal = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
  const hueco = 3;
  const izquierda = horizontal ? medio.x - medido.ancho / 2 : medio.x + hueco;
  const arriba = horizontal ? medio.y - hueco - medido.alto : medio.y - medido.alto / 2;
  return rotuloEn(medido, datos, aLienzo(contexto, izquierda, arriba), contexto.escala);
}

interface DatosDeTrazo {
  readonly puntos: readonly Punto[];
  readonly linea: CategoriaEpistemica;
  readonly grosor: number;
  readonly inicio: Punta;
  readonly fin: Punta;
  readonly clase: TrazoEnEscena['clase'];
}

function trazo(datos: DatosDeTrazo, contexto: Contexto): TrazoEnEscena | null {
  const [primero, segundo, ...resto] = datos.puntos.map((p) => aLienzo(contexto, p.x, p.y));
  if (primero === undefined || segundo === undefined) return null;
  return {
    tipo: 'trazo',
    ...datos,
    grosor: datos.grosor * contexto.escala,
    puntos: [primero, segundo, ...resto],
  };
}

function trazos(lista: readonly DatosDeTrazo[], contexto: Contexto): readonly TrazoEnEscena[] {
  return lista.flatMap((datos) => {
    const enEscena = trazo(datos, contexto);
    return enEscena === null ? [] : [enEscena];
  });
}

function anotarTrazos(
  taller: Taller,
  lista: readonly TrazoEnEscena[],
  propios: readonly RotuloEnEscena[],
  nombre: string,
): void {
  for (const enEscena of lista)
    taller.trazos.push({ puntos: enEscena.puntos, propios: new Set(propios), nombre });
}

function flecha(props: PropsFlecha, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  const enEscena = trazos(
    [
      {
        puntos: props.puntos,
        linea: props.linea ?? 'implementacion',
        grosor: props.grosor ?? 1.25,
        inicio: props.inicio ?? 'ninguna',
        fin: props.fin ?? 'flecha',
        clase: 'flecha',
      },
    ],
    contexto,
  );
  salida.push(...enEscena);
  const rotulo =
    props.rotulo === undefined ? null : rotuloDeTrazo(props.rotulo, props.puntos, contexto, taller, 'nota');
  if (rotulo !== null) {
    salida.push(rotulo);
    taller.rotulo(rotulo, contexto);
  }
  anotarTrazos(taller, enEscena, rotulo === null ? [] : [rotulo], `una flecha en ${contexto.donde}`);
}

function bus(props: PropsBus, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  const linea = props.linea ?? 'implementacion';
  const [a, b] = props.puntos;
  // La barra inclinada, que dice «aquí van muchos hilos», cruza el centro del primer tramo.
  const medio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const enEscena = trazos(
    [
      {
        puntos: props.puntos,
        linea,
        grosor: 3,
        inicio: props.inicio ?? 'ninguna',
        fin: props.fin ?? 'flecha',
        clase: 'bus',
      },
      {
        puntos: [
          { x: medio.x - 4, y: medio.y + 6 },
          { x: medio.x + 4, y: medio.y - 6 },
        ],
        linea,
        grosor: 1.25,
        inicio: 'ninguna',
        fin: 'ninguna',
        clase: 'guia',
      },
    ],
    contexto,
  );
  salida.push(...enEscena);
  const rotulo = rotuloDeTrazo(props.anchura, [a, b], contexto, taller, 'cota');
  if (rotulo !== null) {
    salida.push(rotulo);
    taller.rotulo(rotulo, contexto);
  }
  anotarTrazos(taller, enEscena, rotulo === null ? [] : [rotulo], `un bus en ${contexto.donde}`);
}

function cota(props: PropsCota, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  const { desde, hasta } = props;
  const largo = largoDe(desde, hasta);
  if (largo === 0) {
    taller.problemas.push(`Una cota en ${contexto.donde} no mide nada`);
    return;
  }
  // Normal a la izquierda del sentido de la cota: hacia arriba en una cota que va de izquierda a derecha.
  const normal = { x: (hasta.y - desde.y) / largo, y: -(hasta.x - desde.x) / largo };
  const separacion = props.separacion ?? 12;
  const signo = Math.sign(separacion) || 1;
  const fuera = (p: Punto, d: number): Punto => ({ x: p.x + normal.x * d, y: p.y + normal.y * d });
  const linea = props.linea ?? 'implementacion';
  const enEscena = trazos(
    [
      {
        puntos: [fuera(desde, 2 * signo), fuera(desde, separacion + 4 * signo)],
        linea,
        grosor: 1,
        inicio: 'ninguna',
        fin: 'ninguna',
        clase: 'cota',
      },
      {
        puntos: [fuera(hasta, 2 * signo), fuera(hasta, separacion + 4 * signo)],
        linea,
        grosor: 1,
        inicio: 'ninguna',
        fin: 'ninguna',
        clase: 'cota',
      },
      {
        puntos: [fuera(desde, separacion), fuera(hasta, separacion)],
        linea,
        grosor: 1,
        inicio: 'flecha',
        fin: 'flecha',
        clase: 'cota',
      },
    ],
    contexto,
  );
  salida.push(...enEscena);
  const datos = { ...nota(), clase: 'cota' } as const;
  const medido = medir(props.texto, datos, Infinity, taller, contexto.donde);
  if (medido === null) return;
  const medio = fuera({ x: (desde.x + hasta.x) / 2, y: (desde.y + hasta.y) / 2 }, separacion);
  const horizontal = Math.abs(hasta.x - desde.x) >= Math.abs(hasta.y - desde.y);
  const hueco = 3;
  // El texto va al lado de la línea de cota que no mira a lo medido, sin tocarla.
  const haciaFuera = { x: normal.x * signo, y: normal.y * signo };
  const izquierda = horizontal
    ? medio.x - medido.ancho / 2
    : haciaFuera.x > 0
      ? medio.x + hueco
      : medio.x - hueco - medido.ancho;
  const arriba = horizontal
    ? haciaFuera.y < 0
      ? medio.y - hueco - medido.alto
      : medio.y + hueco
    : medio.y - medido.alto / 2;
  const rotulo = rotuloEn(medido, datos, aLienzo(contexto, izquierda, arriba), contexto.escala);
  salida.push(rotulo);
  taller.rotulo(rotulo, contexto);
  anotarTrazos(taller, enEscena, [rotulo], `la cota «${props.texto}»`);
}

function llave(props: PropsLlave, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  const { x, y, largo, lado } = props;
  const vertical = lado === 'izquierda' || lado === 'derecha';
  const signo = lado === 'derecha' || lado === 'abajo' ? 1 : -1;
  const pico = Math.min(10, largo / 6);
  // Sistema propio de la llave: u a lo largo, v hacia el pico.
  const p = (u: number, v: number): string => {
    const q = aLienzo(contexto, vertical ? x + signo * v : x + u, vertical ? y + u : y + signo * v);
    return `${q.x.toFixed(2)} ${q.y.toFixed(2)}`;
  };
  const m = largo / 2;
  const media = pico / 2;
  const d = [
    `M ${p(0, 0)}`,
    `C ${p(0, media)} ${p(media, media)} ${p(pico, media)}`,
    `L ${p(m - pico, media)}`,
    `C ${p(m - media, media)} ${p(m, media)} ${p(m, pico)}`,
    `C ${p(m, media)} ${p(m + media, media)} ${p(m + pico, media)}`,
    `L ${p(largo - pico, media)}`,
    `C ${p(largo - media, media)} ${p(largo, media)} ${p(largo, 0)}`,
  ].join(' ');
  salida.push({
    tipo: 'curva',
    d,
    linea: props.linea ?? 'implementacion',
    grosor: contexto.escala,
    clase: 'llave',
  });
  // Para las comprobaciones basta el contorno quebrado de la llave, que no se aparta de la curva más de un pelo.
  const contornoDeLlave = (
    [
      [0, 0],
      [pico, media],
      [m - pico, media],
      [m, pico],
      [m + pico, media],
      [largo - pico, media],
      [largo, 0],
    ] as const
  ).map(([u, v]) => aLienzo(contexto, vertical ? x + signo * v : x + u, vertical ? y + u : y + signo * v));
  const datos = nota();
  const medido = medir(props.texto, datos, Infinity, taller, contexto.donde);
  const propios: RotuloEnEscena[] = [];
  if (medido !== null) {
    const hueco = 4;
    const izquierda = vertical
      ? signo > 0
        ? x + pico + hueco
        : x - pico - hueco - medido.ancho
      : x + m - medido.ancho / 2;
    const arriba = vertical
      ? y + m - medido.alto / 2
      : signo > 0
        ? y + pico + hueco
        : y - pico - hueco - medido.alto;
    const rotulo = rotuloEn(medido, datos, aLienzo(contexto, izquierda, arriba), contexto.escala);
    salida.push(rotulo);
    taller.rotulo(rotulo, contexto);
    propios.push(rotulo);
  }
  taller.trazos.push({
    puntos: contornoDeLlave,
    propios: new Set(propios),
    nombre: `la llave «${props.texto}»`,
  });
}

type CajaLocal = PropsLupa['zona'];

function contorno({ x, y, ancho, alto }: CajaLocal): readonly Punto[] {
  return [
    { x, y },
    { x: x + ancho, y },
    { x: x + ancho, y: y + alto },
    { x, y: y + alto },
    { x, y },
  ];
}

function lupa(props: PropsLupa, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  const { zona, detalle } = props;
  const cz = { x: zona.x + zona.ancho / 2, y: zona.y + zona.alto / 2 };
  const cd = { x: detalle.x + detalle.ancho / 2, y: detalle.y + detalle.alto / 2 };
  const enX = Math.abs(cd.x - cz.x) >= Math.abs(cd.y - cz.y);
  const adelante = enX ? cd.x > cz.x : cd.y > cz.y;
  // Las dos líneas que unen la zona con su ampliación salen de los lados que se miran.
  const lado = (c: CajaLocal, final: boolean): readonly [Punto, Punto] => {
    if (enX) {
      const xx = final ? c.x + c.ancho : c.x;
      return [
        { x: xx, y: c.y },
        { x: xx, y: c.y + c.alto },
      ];
    }
    const yy = final ? c.y + c.alto : c.y;
    return [
      { x: c.x, y: yy },
      { x: c.x + c.ancho, y: yy },
    ];
  };
  const [z1, z2] = lado(zona, adelante);
  const [d1, d2] = lado(detalle, !adelante);
  const comun = {
    linea: 'ilustracion',
    grosor: 1,
    inicio: 'ninguna',
    fin: 'ninguna',
    clase: 'lupa',
  } as const;
  const enEscena = trazos(
    [
      { ...comun, puntos: contorno(zona) },
      { ...comun, puntos: contorno(detalle) },
      { ...comun, puntos: [z1, d1] },
      { ...comun, puntos: [z2, d2] },
    ],
    contexto,
  );
  salida.push(...enEscena);
  const propios: RotuloEnEscena[] = [];
  if (props.texto !== undefined) {
    const datos = nota(CUERPO_DE_NOTA, PESO_DE_NOMBRE);
    const medido = medir(props.texto, datos, Infinity, taller, contexto.donde);
    if (medido !== null) {
      const rotulo = rotuloEn(
        medido,
        datos,
        aLienzo(contexto, detalle.x, detalle.y - 4 - medido.alto),
        contexto.escala,
      );
      salida.push(rotulo);
      taller.rotulo(rotulo, contexto);
      propios.push(rotulo);
    }
  }
  anotarTrazos(taller, enEscena, propios, `la lupa en ${contexto.donde}`);
}

function corte(props: PropsCorte, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  const { desde, hasta, nombre } = props;
  const largo = largoDe(desde, hasta);
  if (largo === 0) {
    taller.problemas.push(`El corte ${nombre} en ${contexto.donde} no tiene longitud`);
    return;
  }
  const u = { x: (hasta.x - desde.x) / largo, y: (hasta.y - desde.y) / largo };
  const n = { x: u.y, y: -u.x };
  const extremo = Math.min(14, largo / 4);
  const comun = { linea: 'implementacion', inicio: 'ninguna', clase: 'corte' } as const;
  const enEscena = trazos(
    [
      {
        ...comun,
        puntos: [desde, { x: desde.x + u.x * extremo, y: desde.y + u.y * extremo }],
        grosor: 2.5,
        fin: 'ninguna',
      },
      {
        ...comun,
        puntos: [hasta, { x: hasta.x - u.x * extremo, y: hasta.y - u.y * extremo }],
        grosor: 2.5,
        fin: 'ninguna',
      },
      {
        ...comun,
        puntos: [desde, { x: desde.x + n.x * 12, y: desde.y + n.y * 12 }],
        grosor: 1,
        fin: 'triangulo',
      },
      {
        ...comun,
        puntos: [hasta, { x: hasta.x + n.x * 12, y: hasta.y + n.y * 12 }],
        grosor: 1,
        fin: 'triangulo',
      },
    ],
    contexto,
  );
  salida.push(...enEscena);
  const propios: RotuloEnEscena[] = [];
  const datos = nota(14, PESO_DE_NOMBRE);
  for (const punto of [desde, hasta]) {
    const medido = medir(nombre, datos, Infinity, taller, contexto.donde);
    if (medido === null) continue;
    const base = { x: punto.x + n.x * 20, y: punto.y + n.y * 20 };
    const rotulo = rotuloEn(
      medido,
      datos,
      aLienzo(contexto, base.x - medido.ancho / 2, base.y - medido.alto / 2),
      contexto.escala,
    );
    salida.push(rotulo);
    taller.rotulo(rotulo, contexto);
    propios.push(rotulo);
  }
  anotarTrazos(taller, enEscena, propios, `el corte ${nombre}`);
}

function capa(props: PropsCapa, contexto: Contexto, taller: Taller, salida: ElementoDeEscena[]): void {
  const hijos: ElementoDeEscena[] = [];
  recorrer(props.children, contexto, taller, hijos);
  salida.push({ tipo: 'capa', nombre: props.nombre, hijos });
}

// — Llamadas y comprobación final ——————————————————————————————————————————————————————

function colocarLlamadas(taller: Taller): void {
  for (const { destino, forma, medido, datos, escala, nombre } of taller.llamadas) {
    const contenedora = forma.linaje[0] === undefined ? undefined : taller.formas[forma.linaje[0]];
    const permitidas = new Set(forma.linaje);
    // Las líneas cuentan como cajas de un pelo de grosor: ni el rótulo ni su línea de llamada las pisan.
    const lineas = taller.trazos.flatMap(({ puntos }) =>
      puntos.slice(1).flatMap((b, i) => {
        const caja = envolvente([puntos[i] ?? b, b].map((p) => ({ ...p, ancho: 0, alto: 0 })));
        return caja === null ? [] : [ampliar(caja, 1)];
      }),
    );
    const ocupado = [
      ...taller.rotulos.map(({ rotulo }) => ampliar(rotulo.caja, AIRE)),
      ...taller.formas
        .filter((otra) => otra !== forma && !permitidas.has(otra.numero))
        .map(({ caja }) => caja),
      ...lineas,
    ];
    const llamada = colocarLlamada({
      ancla: forma.caja,
      medida: { ancho: escala * (datos.sangria + medido.ancho), alto: escala * medido.alto },
      ocupado,
      lienzo: contenedora?.caja ?? taller.lienzo,
      distancia: Math.max(6, datos.cuerpo * 0.6) * escala,
    });
    if (llamada === null) {
      taller.problemas.push(`No hay sitio libre alrededor de ${nombre} para su llamada`);
      continue;
    }
    const rotulo: RotuloEnEscena = {
      ...rotuloEn(medido, datos, llamada.caja, escala),
      llamada: { desde: llamada.desde, hasta: llamada.hasta },
    };
    destino.push(rotulo);
    taller.rotulos.push({ rotulo, permitidas });
    taller.trazos.push({
      puntos: [llamada.desde, llamada.hasta],
      propios: new Set([rotulo]),
      nombre: `la llamada de ${nombre}`,
    });
  }
}

function comprobar(taller: Taller): void {
  const { rotulos, formas, trazos: lineas, problemas, lienzo } = taller;
  const colocados = rotulos.map(({ rotulo }, i) => ({ id: String(i), caja: rotulo.caja }));
  const nombre = (id: string): string => {
    const registrado = rotulos[Number(id)];
    return registrado === undefined ? id : textoDe(registrado.rotulo);
  };
  for (const problema of problemasDeRotulos(colocados, lienzo, AIRE)) {
    problemas.push(
      problema.tipo === 'se-sale'
        ? `El rótulo «${nombre(problema.id)}» se sale del lienzo`
        : `Los rótulos «${nombre(problema.a)}» y «${nombre(problema.b)}» se pisan`,
    );
  }
  for (const { rotulo, permitidas } of rotulos) {
    for (const forma of formas) {
      if (!permitidas.has(forma.numero) && seSolapan(rotulo.caja, forma.caja)) {
        problemas.push(`El rótulo «${textoDe(rotulo)}» pisa ${forma.nombre}`);
      }
    }
  }
  for (const { puntos, propios, nombre } of lineas) {
    for (const { rotulo } of rotulos) {
      if (propios.has(rotulo)) continue;
      if (puntos.slice(1).some((b, i) => segmentoCruzaCaja(puntos[i] ?? b, b, rotulo.caja))) {
        problemas.push(`${conMayuscula(nombre)} tacha el rótulo «${textoDe(rotulo)}»`);
      }
    }
  }
  for (const hermanas of taller.hermanas.values()) {
    hermanas.forEach((a, i) => {
      for (const b of hermanas.slice(i + 1)) {
        const mismaRejilla = a.rejilla !== null && a.rejilla === b.rejilla;
        if (!mismaRejilla && seSolapan(a.caja, b.caja))
          problemas.push(`${conMayuscula(a.nombre)} y ${b.nombre} se montan`);
      }
    });
  }
}

const PRIMITIVAS: readonly unknown[] = [
  Bloque,
  Bus,
  Capa,
  Celdas,
  Corte,
  Cota,
  Flecha,
  Grupo,
  Llave,
  Lupa,
  Rotulo,
];

/** Compone un dibujo cuya raíz es un `<Lienzo>`, o un componente que lo devuelve. */
export function componer(dibujo: ReactNode, opciones: OpcionesDeComposicion = {}): Composicion {
  if (!isValidElement(dibujo)) throw new Error('Un dibujo empieza por <Lienzo>');
  if (!es<PropsLienzo>(dibujo, Lienzo)) {
    const esPrimitiva = PRIMITIVAS.some((primitiva) => dibujo.type === primitiva);
    if (!esPrimitiva && esFuncionDeDibujo(dibujo.type)) return componer(dibujo.type(dibujo.props), opciones);
    throw new Error('Un dibujo empieza por <Lienzo>');
  }
  const { ancho, alto, titulo, descripcion, children } = dibujo.props;
  const taller = new Taller({ x: 0, y: 0, ancho, alto }, opciones.numeros ?? new Map());
  const elementos: ElementoDeEscena[] = [];
  recorrer(
    children,
    { dx: 0, dy: 0, escala: 1, pieza: null, nivel: 0, contenedor: null, donde: 'el lienzo' },
    taller,
    elementos,
  );
  colocarLlamadas(taller);
  comprobar(taller);
  return { escena: { ancho, alto, titulo, descripcion, elementos }, problemas: taller.problemas };
}
