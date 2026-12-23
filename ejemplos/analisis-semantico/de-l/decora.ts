// node decora.ts programa.l: el árbol, con lo que ha apuntado el análisis
import type { Nodo } from './arbol.ts';
import { analiza, lee } from './analiza.ts';
import { escribe } from './tipos.ts';

const { declaraciones, nombres, tipos } = analiza(
  lee(process.argv[2] ?? ''),
);

function decora(nodo: Nodo, sangria = ''): void {
  const tipo = tipos.tipos.get(nodo);
  const declara = nombres.declarados.get(nodo);
  const usa = nombres.usos.get(nodo);
  const suyo = declara === undefined ? null : tipos.gamma.get(declara);
  const mio = tipo ?? suyo;
  const partes = [
    `${sangria}${nodo.clase} ${nodo.texto}`.trimEnd().padEnd(30),
    (mio ? escribe(mio) : '').padEnd(6),
    usa?.sitio ? `el de la línea ${usa.sitio.linea}` : '',
    tipos.versiones.get(nodo) ?? '',
  ];
  console.log(partes.join(' ').trimEnd());
  for (const hijo of nodo.hijos)
    if (hijo.clase !== 'tipo' && hijo.clase !== 'retorno')
      decora(hijo, `${sangria}  `);
}
for (const nodo of declaraciones) decora(nodo);
