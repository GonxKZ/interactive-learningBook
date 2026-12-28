// node deriva.ts 'expresión' [nombre:Tipo …]
// La derivación de un tipo, con cada regla debajo de sus premisas.
import type { Nodo } from './arbol.ts';
import { Comprobador } from './comprueba.ts';
import { expresion, EN_MEDIO } from './expresiones.ts';
import { Lector } from './lector.ts';
import { Resolutor } from './nombres.ts';
import { DATOS, ERROR, escribe, VERSIONES, type Tipo } from './tipos.ts';

const [texto = '', ...conTipo] = process.argv.slice(2);
const nombres = new Resolutor();
const tipos = new Comprobador(nombres);
for (const uno of conTipo) {
  const [nombre = '', tipo = ''] = uno.split(':');
  const nodo = {
    clase: 'parametro',
    texto: nombre,
    sitio: { linea: 0, columna: 0 },
    hijos: [],
  };
  nombres.declara(nodo);
  const simbolo = nombres.declarados.get(nodo);
  if (simbolo) tipos.gamma.set(simbolo, DATOS.get(tipo) ?? ERROR);
}
const raiz = expresion(new Lector(texto));
nombres.recorre(raiz);
tipos.expresion(raiz);

/** La expresión como texto, con los paréntesis que hagan falta. */
function comoTexto(nodo: Nodo): string {
  const { clase, texto: t, hijos } = nodo;
  if (clase === 'unaria')
    return `${t}${t === '-' ? '' : ' '}${hijos.map(comoTexto).join('')}`;
  if (clase === 'llamada') {
    const [f = '', ...argumentos] = hijos.map(comoTexto);
    return `${f}(${argumentos.join(', ')})`;
  }
  if (clase !== 'binaria') return t;
  const fuerza = (n: Nodo) =>
    n.clase === 'binaria' ? (EN_MEDIO.get(n.texto)?.fuerza ?? 99) : 99;
  return hijos
    .map((hijo, i) =>
      fuerza(hijo) < fuerza(nodo) + i
        ? `(${comoTexto(hijo)})`
        : comoTexto(hijo),
    )
    .join(` ${t} `);
}

const conTipoDe = (varias: string, elegida: string): string => {
  const v = VERSIONES.get(varias)?.find((una) => una.nombre === elegida);
  if (v === undefined) return elegida;
  const fn: Tipo = { clase: 'fn', parametros: v.pide, retorno: v.da };
  return `${elegida} : ${escribe(fn)}`;
};

// region: dibuja
/** Un dibujo es una lista de líneas del mismo ancho. La última, abajo. */
function dibuja(nodo: Nodo): string[] {
  const tipo = escribe(tipos.tipos.get(nodo) ?? ERROR);
  const juicio = `Γ ⊢ ${comoTexto(nodo)} : ${tipo}`;
  if (nodo.clase === 'nombre')
    return pon([`(${nodo.texto} : ${tipo}) ∈ Γ`], juicio);
  // De una con varias versiones se enseña la elegida, que es la que cuenta.
  const elegida = tipos.versiones.get(nodo);
  const premisas = nodo.hijos.map((hijo, i) =>
    i === 0 && elegida ? [conTipoDe(hijo.texto, elegida)] : dibuja(hijo),
  );
  return pon(junta(premisas), juicio);
}
// endregion

/** Varios dibujos, uno al lado de otro, apoyados en el mismo suelo. */
function junta(dibujos: string[][]): string[] {
  const alto = Math.max(0, ...dibujos.map((d) => d.length));
  return Array.from({ length: alto }, (_, i) =>
    dibujos
      .map((d) => {
        const ancho = d[0]?.length ?? 0;
        return d[i - alto + d.length] ?? ' '.repeat(ancho);
      })
      .join('   '),
  );
}
function pon(encima: string[], juicio: string): string[] {
  const ancho = Math.max(juicio.length, encima[0]?.length ?? 0);
  const centra = (linea: string) =>
    linea
      .padStart(linea.length + Math.floor((ancho - linea.length) / 2))
      .padEnd(ancho);
  return [...encima.map(centra), '─'.repeat(ancho), centra(juicio)];
}

for (const linea of dibuja(raiz)) console.log(linea.trimEnd());
for (const { mensaje } of [...nombres.avisos, ...tipos.avisos])
  console.log(`\n${mensaje}`);
