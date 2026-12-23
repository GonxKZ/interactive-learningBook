import type { Nodo } from './arbol.ts';
import { expresion } from './expresiones.ts';
import { crea, type Lector } from './lector.ts';
import { intenta } from './recupera.ts';

// region: bloque
/** bloque = "{" , { sentencia } , "}" ; */
export function bloque(l: Lector): Nodo {
  const abre = l.pide('{');
  const sentencias: Nodo[] = [];
  while (!l.hay('}') && l.mira().clase !== 'fin')
    sentencias.push(...intenta(l, sentencia));
  l.pide('}');
  return crea('bloque', { ...abre, texto: '' }, ...sentencias);
}
// endregion

// region: sentencia
function sentencia(l: Lector): Nodo {
  if (l.hay('sea') || l.hay('var')) return ligadura(l);
  if (l.hay('si')) return si(l);
  if (l.hay('para')) return para(l);
  if (l.hay('devuelve')) return devuelve(l);
  if (l.mira().clase === 'nombre' && l.mira(1).texto === '=')
    return asignacion(l);
  const valor = expresion(l);
  l.pide(';');
  return valor;
}
// endregion

/** ("sea" | "var") , NOMBRE , [ ":" , tipo ] , "=" , expresion , ";" */
function ligadura(l: Lector): Nodo {
  const { texto: palabra } = l.pasa();
  const nombre = l.nombre();
  const elTipo = l.quita(':') ? [tipo(l)] : [];
  l.pide('=');
  const valor = expresion(l);
  l.pide(';');
  return crea(palabra, nombre, ...elTipo, valor);
}

function asignacion(l: Lector): Nodo {
  const nombre = l.pasa();
  l.pide('=');
  const valor = expresion(l);
  l.pide(';');
  return crea('asigna', nombre, valor);
}

// region: si
/** "si" , condicion , bloque , [ "sino" , ( si | bloque ) ] ; */
function si(l: Lector): Nodo {
  const { sitio } = l.pide('si');
  const partes = [expresion(l, 0, false), bloque(l)];
  if (l.quita('sino')) partes.push(l.hay('si') ? si(l) : bloque(l));
  return { clase: 'si', texto: '', sitio, hijos: partes };
}
// endregion

/** "para" , NOMBRE , "en" , condicion , ".." , condicion , bloque ; */
function para(l: Lector): Nodo {
  l.pide('para');
  const nombre = l.nombre();
  l.pide('en');
  const desde = expresion(l, 0, false);
  l.pide('..');
  return crea('para', nombre, desde, expresion(l, 0, false), bloque(l));
}

function devuelve(l: Lector): Nodo {
  const { sitio } = l.pide('devuelve');
  const hijos = l.hay(';') ? [] : [expresion(l)];
  l.pide(';');
  return { clase: 'devuelve', texto: '', sitio, hijos };
}

function tipo(l: Lector): Nodo {
  if (!l.hay('fn')) return crea('tipo', l.nombre());
  const fn = l.pasa();
  l.pide('(');
  const parametros = l.lista(')', () => tipo(l));
  return crea('tipo', fn, ...parametros, ...retorno(l));
}
const retorno = (l: Lector): Nodo[] =>
  l.hay('->') ? [crea('retorno', l.pasa(), tipo(l))] : [];

const conTipo = (l: Lector, clase: string) => (): Nodo => {
  const nombre = l.nombre();
  l.pide(':');
  return crea(clase, nombre, tipo(l));
};

export function firma(l: Lector): Nodo[] {
  l.pide('(');
  return [...l.lista(')', conTipo(l, 'parametro'), true), ...retorno(l)];
}

function declaracion(l: Lector): Nodo {
  if (l.hay('sea')) return ligadura(l);
  if (l.quita('estructura')) {
    const nombre = l.nombre();
    l.pide('{');
    return crea(
      'estructura',
      nombre,
      ...l.lista('}', conTipo(l, 'campo'), true),
    );
  }
  if (l.hay('fn') || l.hay('regla')) {
    const { texto: palabra } = l.pasa();
    return crea(palabra, l.nombre(), ...firma(l), bloque(l));
  }
  return l.falta('una declaración');
}

/** programa = { declaracion } ; */
export function programa(l: Lector): Nodo[] {
  const declaraciones: Nodo[] = [];
  while (l.mira().clase !== 'fin')
    declaraciones.push(...intenta(l, declaracion));
  return declaraciones;
}
