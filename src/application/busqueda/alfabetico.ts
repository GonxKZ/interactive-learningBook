/**
 * El índice alfabético del final del libro: términos, capítulos, láminas, laboratorios, historia, todo
 * junto y por orden alfabético, con los nombres en inglés que mandan al español.
 *
 * No están los apartados, las piezas, las escenas ni las obras. Son más de quince mil, cada uno está en la
 * página de lo que lo contiene, y buscando una palabra salen todos.
 */
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Nombrado } from './nombrados.ts';
import { renglonDe } from './renglon.ts';
import type { Renglon } from './renglon.ts';
import { palabrasDe, raizDe } from './texto.ts';

export interface RenglonDelIndice extends Renglon {
  readonly nombre: string;
  readonly elemento: Elemento;
  /** Si el nombre es otra manera de llamar a algo, cómo lo llama el libro. */
  readonly vease: string | null;
}

export interface LetraDelIndice {
  readonly letra: string;
  readonly renglones: readonly RenglonDelIndice[];
}

/** Lo que no empieza por letra, como «2PC», va delante. */
const OTROS = '#';
export const LETRAS: readonly string[] = [OTROS, ...Array.from('ABCDEFGHIJKLMNÑOPQRSTUVWXYZ')];

const enEspanol = new Intl.Collator('es', { numeric: true, ignorePunctuation: true });

/**
 * «El muro de memoria» se busca en la eme: «muro de memoria, El». Un título largo es ya una frase, y dada la
 * vuelta no se entiende: «Un acceso es un punto en el espacio y en el tiempo» se queda como está. Con una
 * cifra detrás del artículo, igual.
 */
export function paraOrdenar(titulo: string): string {
  const partes = /^(?<articulo>El|La|Los|Las|Un|Una|Unos|Unas) (?<resto>[^\s\d]\S*(?: \S+){0,5})$/u.exec(
    titulo,
  )?.groups;
  return partes === undefined ? titulo : `${partes['resto'] ?? ''}, ${partes['articulo'] ?? ''}`;
}

export function letraDe(nombre: string): string {
  const [primera = ''] = /[\p{L}\p{N}]/u.exec(nombre) ?? [];
  const mayuscula = primera.toUpperCase();
  if (mayuscula === 'Ñ') return mayuscula;
  const sinTilde = mayuscula.normalize('NFD').charAt(0);
  return /[A-Z]/u.test(sinTilde) ? sinTilde : OTROS;
}

/** Igual para «dirección virtual» y «direcciones virtuales», que irían seguidas en la misma página. */
const raicesDe = (nombre: string): string =>
  palabrasDe(nombre)
    .map(({ forma }) => raizDe(forma))
    .join(' ');

/** Los otros nombres que no son el mismo con un plural o una tilde. */
function otrosNombres({ titulo, alias }: Nombrado): readonly string[] {
  const vistos = new Set([raicesDe(titulo)]);
  return alias.filter((otro) => {
    const raices = raicesDe(otro);
    const nuevo = !vistos.has(raices);
    vistos.add(raices);
    return nuevo;
  });
}

function renglonesDe(nombrado: Nombrado): readonly RenglonDelIndice[] {
  const { elemento, titulo } = nombrado;
  const propio = { ...renglonDe(nombrado), nombre: paraOrdenar(titulo), elemento, vease: null };
  if (claseDe(elemento) !== 'termino') return [propio];
  return [
    propio,
    ...otrosNombres(nombrado).map((otro) => ({
      nombre: otro,
      elemento,
      vease: titulo,
      detalle: '',
      lugar: '',
    })),
  ];
}

export function indiceAlfabetico(nombrados: readonly Nombrado[]): readonly LetraDelIndice[] {
  const renglones = nombrados
    .filter(({ elemento }) => claseDe(elemento) !== 'recurso' && !elemento.includes('#'))
    .flatMap(renglonesDe)
    .toSorted((uno, otro) => enEspanol.compare(uno.nombre, otro.nombre));
  const porLetra = Map.groupBy(renglones, ({ nombre }) => letraDe(nombre));
  return LETRAS.flatMap((letra) => {
    const suyos = porLetra.get(letra);
    return suyos === undefined ? [] : [{ letra, renglones: suyos }];
  });
}
