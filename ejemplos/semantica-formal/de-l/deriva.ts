// node deriva.ts 'expresión o sentencia;' [nombre=valor …]
// La derivación de paso grande, con cada regla debajo de sus premisas.
import { deja, seguidas, vale, VACIO, Para } from './grande.ts';
import type { Derivacion, Sigma } from './grande.ts';
import type { Nodo } from './arbol.ts';
import { leeExpresion, leeSentencias } from './lee.ts';
import { crea } from './valores.ts';

const [que = '', ...datos] = process.argv.slice(2);
const inicial = seguidas(
  leeSentencias(
    datos.map((d) => `var ${d.replace('=', ' = ')};`).join(' '),
  ),
  VACIO,
).at(-1);
const con = inicial?.da ?? VACIO;

/** El almacén del principio es σ, y los demás, σ₁, σ₂… según aparecen. */
const vistos: string[] = [];
const escrito = ({ entorno, almacen }: Sigma) =>
  `{${[...entorno].map(([n, c]) => `${n}: ${almacen.get(c)?.texto}`).join(', ')}}`;
function sigma(uno: Sigma): string {
  const texto = escrito(uno);
  if (!vistos.includes(texto)) vistos.push(texto);
  return `σ${'₁₂₃₄₅₆₇₈₉'[vistos.indexOf(texto) - 1] ?? ''}`;
}

// region: dibuja
function dibuja({
  que,
  con,
  da,
  premisas,
}: Derivacion<Nodo | Sigma>): string[] {
  const antes = sigma(con);
  const encima = junta(premisas.map(dibuja));
  const resultado = 'clase' in da ? da.texto : sigma(da);
  return pon(encima, `⟨${que}, ${antes}⟩ ⇓ ${resultado}`);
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

sigma(con);
const sentencias = /[;}]$/u.test(que) ? leeSentencias(que) : [];
const [primera, segunda] = sentencias;
const sentencia = segunda ? crea('bloque', '', ...sentencias) : primera;
try {
  const todo = sentencia
    ? deja(sentencia, con)
    : vale(leeExpresion(que), con);
  for (const linea of dibuja(todo)) console.log(linea.trimEnd());
  if (datos.length > 0) console.log();
  if (datos.length > 0)
    vistos.forEach((s, i) =>
      console.log(`σ${'₁₂₃₄₅₆₇₈₉'[i - 1] ?? ''} = ${s}`),
    );
} catch (e) {
  if (!(e instanceof Para)) throw e;
  console.log(`no hay derivación: ${e.fallo}`);
}
