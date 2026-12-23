// node nombra.ts pasos|tabla|usos programa.l
import type { Nodo } from './arbol.ts';
import { analiza, lee } from './analiza.ts';
import { Lector } from './lector.ts';
import { Resolutor, type Simbolo } from './nombres.ts';
import { programa } from './sentencias.ts';

const [que = 'tabla', archivo = ''] = process.argv.slice(2);
const donde = ({ sitio }: Pick<Simbolo, 'sitio'>) =>
  sitio === null ? 'de L' : `${sitio.linea}:${sitio.columna}`;

/** Cada cosa que hace el resolutor, con la pila de ámbitos al lado. */
function pasos(): void {
  const r = new Resolutor();
  const pila = () =>
    r.ambitos
      .slice(1) // el de fuera del todo es el de L
      .map((ambito) => `{ ${[...ambito.keys()].join(' ')} }`)
      .join(' ')
      .replaceAll('{  }', '{ }');
  r.alDar = (hace, nodo: Nodo, simbolo) => {
    const { linea } = nodo.sitio;
    const frase = {
      abre: 'abre un ámbito',
      cierra: 'cierra el ámbito',
      declara: `declara ${nodo.texto}`,
      busca: `busca ${nodo.texto}`,
    }[hace];
    const sale =
      hace !== 'busca'
        ? ''
        : simbolo === undefined
          ? 'no está'
          : simbolo.sitio === null
            ? 'es de L'
            : `es el de la línea ${simbolo.sitio.linea}`;
    const numero = hace === 'cierra' ? '' : String(linea);
    console.log(
      `${numero.padStart(2)}  ${(frase ?? '').padEnd(18)}${sale.padEnd(24)}${pila()}`.trimEnd(),
    );
  };
  r.programa(programa(new Lector(lee(archivo))));
}

/** Una línea por variable, por función. */
function tabla(): void {
  const { nombres } = analiza(lee(archivo));
  const simbolos = [...nombres.declarados.values()];
  for (const funcion of nombres.funciones) {
    console.log(`${funcion.nombre}: ${funcion.ranuras} ranuras`);
    for (const s of simbolos.filter((uno) => uno.funcion === funcion))
      console.log(
        `  ${s.ranura}  ${s.nombre.padEnd(9)} ${s.clase.padEnd(9)} ` +
          `línea ${s.sitio?.linea}${s.capturada ? ', capturada' : ''}`,
      );
    if (funcion.capturas.length > 0)
      console.log(
        `  captura ${funcion.capturas.map((s) => s.nombre).join(', ')}`,
      );
  }
}

/** Cada uso con su declaración. */
function usos(): void {
  const { nombres } = analiza(lee(archivo));
  const lista = [...nombres.usos].sort(
    ([{ sitio: a }], [{ sitio: b }]) =>
      a.linea - b.linea || a.columna - b.columna,
  );
  for (const [nodo, simbolo] of lista)
    console.log(
      `${donde(nodo).padEnd(6)} ${nodo.texto.padEnd(9)} ${donde(simbolo)}`,
    );
}

if (que === 'pasos') pasos();
else if (que === 'usos') usos();
else tabla();
