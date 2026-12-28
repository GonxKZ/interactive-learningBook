/** Piezas de prosa colocadas en su sitio del archivo, para cualquier formato. */
import { partir, type Trozo } from '#dominio/anatomia/relato.ts';
import type { ClaseDePieza, Pieza } from '#dominio/prosa/documento.ts';
import { analizarMarcado } from '#dominio/texto/marcado.ts';
import { alinear } from './alinear.ts';

export interface Marcas {
  readonly negrita?: boolean;
  readonly cursiva?: boolean;
  readonly enlazada?: boolean;
}

/** Las piezas de un texto visible, colocadas sobre lo escrito a partir de `inicio`. */
export function piezasDe(
  clase: ClaseDePieza,
  visible: string,
  fuente: string,
  inicio: number,
  marcas: Marcas = {},
): Pieza[] {
  return alinear(visible, fuente, inicio).map(({ texto, inicio: donde }) => ({
    clase,
    texto,
    inicio: donde,
    ...(marcas.negrita === true ? { negrita: true } : {}),
    ...(marcas.cursiva === true ? { cursiva: true } : {}),
    ...(marcas.enlazada === true ? { enlazada: true } : {}),
  }));
}

/**
 * Las piezas de un texto escrito con el marcado de los datos (`código`, *énfasis*, **fuerza**,
 * [[término|rótulo]]), que empieza en `inicio` del archivo. Si el marcado está mal escrito, se lee
 * entero como prosa: el error ya lo señala la comprobación del contenido.
 */
export function piezasDeMarcado(texto: string, fuente: string, inicio: number): Pieza[] {
  const { fragmentos, errores } = analizarMarcado(texto);
  if (errores.length > 0) return piezasDe('texto', texto, fuente, inicio);
  const piezas: Pieza[] = [];
  let cursor = inicio;
  for (const fragmento of fragmentos) {
    const visible = fragmento.texto ?? (fragmento.clase === 'termino' ? fragmento.id : '');
    const clase: ClaseDePieza =
      fragmento.clase === 'codigo' || (fragmento.clase === 'termino' && fragmento.texto === null)
        ? 'codigo'
        : 'texto';
    const nuevas = piezasDe(clase, visible, fuente, cursor, {
      negrita: fragmento.clase === 'fuerza',
      cursiva: fragmento.clase === 'enfasis',
      enlazada: fragmento.clase === 'termino',
    });
    const ultima = nuevas.at(-1);
    if (ultima !== undefined) cursor = ultima.inicio + ultima.texto.length;
    piezas.push(...nuevas);
  }
  return piezas;
}

/**
 * Las piezas de un párrafo del relato de una lámina, que empieza en `inicio` del archivo. No se leen el
 * destino de un enlace ni la obra que se cita. Con una marca sin cerrar se lee entero como prosa: el error
 * ya lo señala la prueba de los relatos.
 */
export function piezasDeRelato(parrafo: string, fuente: string, inicio: number): Pieza[] {
  let trozos: readonly Trozo[];
  try {
    trozos = partir(parrafo);
  } catch {
    return piezasDe('texto', parrafo, fuente, inicio);
  }
  const piezas: Pieza[] = [];
  let cursor = inicio;
  const poner = (clase: ClaseDePieza, visible: string, marcas: Marcas = {}): void => {
    const nuevas = piezasDe(clase, visible, fuente, cursor, marcas);
    const ultima = nuevas.at(-1);
    if (ultima !== undefined) cursor = ultima.inicio + ultima.texto.length;
    piezas.push(...nuevas);
  };
  const saltarTras = (signo: string): void => {
    const donde = fuente.indexOf(signo, cursor);
    if (donde !== -1) cursor = donde + signo.length;
  };
  for (const trozo of trozos) {
    if (trozo.clase === 'cita') saltarTras('}');
    else if (trozo.clase === 'pieza' || trozo.clase === 'caso') {
      for (const { clase, texto } of trozo.palabras) poner(clase, texto);
      saltarTras(')');
    } else if (trozo.clase === 'codigo') poner('codigo', trozo.texto);
    else poner('texto', trozo.texto, { cursiva: trozo.clase === 'ingles' });
  }
  return piezas;
}

/** Quita los blancos del principio y del final de una fila de piezas, sin moverlas de sitio. */
export function recortar(piezas: readonly Pieza[]): Pieza[] {
  const recortadas = [...piezas];
  const primera = recortadas[0];
  if (primera !== undefined) {
    const blancos = primera.texto.length - primera.texto.trimStart().length;
    recortadas[0] = { ...primera, texto: primera.texto.slice(blancos), inicio: primera.inicio + blancos };
  }
  const indice = recortadas.length - 1;
  const ultima = recortadas[indice];
  if (ultima !== undefined) recortadas[indice] = { ...ultima, texto: ultima.texto.trimEnd() };
  return recortadas.filter((pieza) => pieza.texto !== '');
}
