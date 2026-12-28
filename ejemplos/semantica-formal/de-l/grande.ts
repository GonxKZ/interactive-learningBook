// Las reglas de paso grande de L, para el mismo trozo que `pequeno.ts`.
import type { Nodo } from './arbol.ts';
import { comoSentencia, comoTexto } from './texto.ts';
import { bool, crea, cuenta, entero, type Fallo } from './valores.ts';

export type Sigma = {
  entorno: Map<string, number>;
  almacen: Map<number, Nodo>;
  salida: string[];
};
/** Una regla aplicada, con lo que ha hecho falta para poder aplicarla. */
export type Derivacion<Da> = {
  que: string;
  con: Sigma;
  premisas: Derivacion<Nodo | Sigma>[];
  da: Da;
};
export class Para extends Error {
  fallo: Fallo | 'atascado';
  constructor(fallo: Fallo | 'atascado') {
    super(fallo);
    this.fallo = fallo;
  }
}
const atasco = (): never => {
  throw new Para('atascado');
};
const una = (nodo: Nodo | undefined): Nodo => nodo ?? atasco();

// region: expresion
/** ⟨e, σ⟩ ⇓ v */
export function vale(e: Nodo, con: Sigma): Derivacion<Nodo> {
  const regla = (da: Nodo, ...premisas: Derivacion<Nodo>[]) => ({
    que: comoTexto(e),
    con,
    premisas,
    da,
  });
  if (e.clase === 'nombre') {
    const celda = con.entorno.get(e.texto) ?? -1;
    return regla(una(con.almacen.get(celda)));
  }
  if (e.hijos.length === 0) return regla(e); // un número ya es su valor
  if (e.clase === 'llamada') return regla(...textoDe(e, con));
  const a = vale(una(e.hijos[0]), con);
  if (e.clase === 'unaria') return regla(niega(e.texto, a.da), a);
  if (e.texto === 'y' || e.texto === 'o') {
    if (a.da.clase !== 'bool') return atasco();
    const decide = e.texto === 'y' ? 'falso' : 'cierto';
    if (a.da.texto === decide) return regla(a.da, a);
    const b = vale(una(e.hijos[1]), con);
    return regla(b.da, a, b);
  }
  const b = vale(una(e.hijos[1]), con);
  return regla(bien(cuenta(e.texto, a.da, b.da)), a, b);
}
// endregion

function bien(da: Nodo | Fallo | undefined): Nodo {
  if (typeof da === 'string') throw new Para(da);
  return una(da);
}
function niega(signo: string, a: Nodo): Nodo {
  if (signo === '-') return bien(cuenta('-', entero(0n), a));
  return a.clase === 'bool' ? bool(a.texto === 'falso') : atasco();
}
function textoDe(e: Nodo, con: Sigma): [Nodo, Derivacion<Nodo>] {
  const b = vale(una(e.hijos[1]), con);
  if (e.hijos[0]?.texto !== 'texto' || b.da.clase !== 'entero') atasco();
  return [crea('texto', `"${b.da.texto}"`), b];
}

// region: sentencia
/** ⟨s, σ⟩ ⇓ σ′ */
export function deja(s: Nodo, con: Sigma): Derivacion<Sigma> {
  const [a, b, c] = s.hijos;
  const regla = (
    da: Sigma,
    ...premisas: Derivacion<Nodo | Sigma>[]
  ): Derivacion<Sigma> => ({ que: comoSentencia(s), con, premisas, da });

  if (s.clase === 'bloque') {
    const todas = seguidas(s.hijos, con);
    const fin = todas.at(-1)?.da ?? con;
    return regla({ ...fin, entorno: con.entorno }, ...todas);
  }
  if (s.clase === 'llamada') return escribe(s, con, regla);
  const v = vale(una(a), con);
  if (s.clase === 'sea' || s.clase === 'var')
    return regla(nueva(con, s.texto, v.da), v);
  if (s.clase === 'asigna') {
    const celda = con.entorno.get(s.texto) ?? atasco();
    return regla(cambia(con, celda, v.da), v);
  }
  if (s.clase === 'si') {
    if (v.da.clase !== 'bool') return atasco();
    const elegido = v.da.texto === 'cierto' ? b : c;
    if (elegido === undefined) return regla(con, v);
    const dentro = deja(elegido, con);
    return regla(dentro.da, v, dentro);
  }
  if (s.clase !== 'para') return atasco();
  const hasta = vale(una(b), con);
  if (BigInt(v.da.texto) >= BigInt(hasta.da.texto))
    return regla(con, v, hasta);
  const cuerpo = una(c).hijos;
  const vuelta = deja(
    crea('bloque', '', crea('sea', s.texto, v.da), ...cuerpo),
    con,
  );
  const sigue = entero(BigInt(v.da.texto) + 1n);
  const otras = deja(
    { ...s, hijos: [sigue, hasta.da, una(c)] },
    vuelta.da,
  );
  return regla(otras.da, v, hasta, vuelta, otras);
}

/** Cada sentencia empieza con lo que ha dejado la anterior. */
export function seguidas(ss: Nodo[], con: Sigma): Derivacion<Sigma>[] {
  const hechas: Derivacion<Sigma>[] = [];
  for (const s of ss) hechas.push(deja(s, hechas.at(-1)?.da ?? con));
  return hechas;
}
// endregion

function escribe(
  s: Nodo,
  con: Sigma,
  regla: (da: Sigma, ...p: Derivacion<Nodo>[]) => Derivacion<Sigma>,
): Derivacion<Sigma> {
  const [f, b] = s.hijos;
  const v = vale(una(b), con);
  if (f?.texto !== 'escribe' || v.da.clase !== 'texto') return atasco();
  const linea = v.da.texto.slice(1, -1);
  return regla({ ...con, salida: [...con.salida, linea] }, v);
}
const cambia = (con: Sigma, celda: number, valor: Nodo): Sigma => ({
  ...con,
  almacen: new Map(con.almacen).set(celda, valor),
});
function nueva(con: Sigma, nombre: string, valor: Nodo): Sigma {
  const celda = con.almacen.size;
  const entorno = new Map(con.entorno).set(nombre, celda);
  return { ...cambia(con, celda, valor), entorno };
}
export const VACIO: Sigma = {
  entorno: new Map(),
  almacen: new Map(),
  salida: [],
};
