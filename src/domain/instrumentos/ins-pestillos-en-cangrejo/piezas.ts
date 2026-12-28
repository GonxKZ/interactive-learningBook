/** Lo que se puede tocar: cada hilo, y el árbol con sus páginas. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { esHoja, esSegura, RAIZ } from './arbol.ts';
import type { Pagina } from './arbol.ts';
import { comoEsta, quienesTienen, quienEs } from './hilos.ts';
import type { Estado, Hilo, Protocolo } from './hilos.ts';

export const idDeHilo = (hilo: string): IdPieza => `hilo/${hilo}`;
export const idDePagina = (pagina: string): IdPieza =>
  `arbol/${pagina === RAIZ ? 'raiz' : pagina.toLowerCase()}`;
export const piezas = ({ hilos }: Estado): readonly IdPieza[] => [
  ...hilos.map(({ id }) => idDeHilo(id)),
  'arbol',
];

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
export const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;
/** «la A», «la raíz y la A». */
export function lasPaginas(paginas: readonly string[]): string {
  const nombres = paginas.map((pagina) => `la ${pagina}`);
  const ultima = nombres.pop() ?? 'ninguna';
  return nombres.length === 0 ? ultima : `${nombres.join(', ')} y ${ultima}`;
}

const COMO_BAJA: Readonly<Record<Protocolo, string>> = {
  nada: 'No coge ningún pestillo. Mira las páginas como estén en ese momento.',
  cangrejo:
    'No suelta la página de arriba hasta que tiene la de abajo. Así nadie la puede cambiar entre medias.',
  optimista: 'Baja leyendo, y solo coge la hoja para escribir. Si resulta que está llena, empieza otra vez.',
  derecha: 'Tiene un pestillo cada vez. Si la hoja se ha partido entretanto, pasa a la de su derecha.',
};

function porQue({ protocolo }: Estado, { que, aLoSeguro }: Hilo): string {
  if (que === 'busca') return protocolo === 'optimista' ? COMO_BAJA.cangrejo : COMO_BAJA[protocolo];
  if (aLoSeguro)
    return 'Coge las páginas solo para él. Suelta las de arriba cuando llega a una en la que cabe otra clave.';
  return COMO_BAJA[protocolo];
}

const delHilo = (estado: Estado, hilo: Hilo): PiezaViva => ({
  id: idDeHilo(hilo.id),
  padre: null,
  nombre: conMayuscula(quienEs(hilo)),
  valor: comoEsta(estado, hilo),
  explicacion: porQue(estado, hilo),
  cifras: [
    cifra('Tiene cogidas', hilo.tiene.length === 0 ? 'ninguna' : lasPaginas(hilo.tiene)),
    cifra('Pasos que ha esperado', String(hilo.esperado)),
  ],
  partes: [],
  relaciones: hilo.tiene.map((pagina) => ({
    tipo: 'posee',
    hacia: idDePagina(pagina),
    explicacion: 'Tiene su pestillo.',
  })),
});

/** Si se llega a ella desde la raíz. Una recién creada todavía no cuelga de nadie. */
export const cuelga = ({ arbol }: Pick<Estado, 'arbol'>, id: string): boolean =>
  arbol.paginas[0]?.id === id || arbol.paginas.some(({ hijos }) => hijos?.includes(id) === true);

function deLaPagina(estado: Estado, pagina: Pagina): PiezaViva {
  const { arbol, protocolo } = estado;
  const { id, claves, hijos, hasta, derecha } = pagina;
  const cogida = quienesTienen(estado, id);
  const hacia = (otra: string, explicacion: string): RelacionViva => ({
    tipo: 'apunta',
    hacia: idDePagina(otra),
    explicacion,
  });
  const llena = esSegura(arbol, pagina)
    ? `Le cabe otra clave, así que lo que se parta debajo se queda aquí.`
    : `Está llena, con ${claves.length}. Si llega otra se tiene que partir.`;
  return {
    id: idDePagina(id),
    padre: 'arbol',
    nombre: id === RAIZ ? 'La raíz' : `La ${esHoja(pagina) ? 'hoja' : 'página'} ${id}`,
    valor: claves.join(' '),
    explicacion: cuelga(estado, id)
      ? llena
      : 'Acaba de crearse. Todavía no hay ninguna página de arriba que lleve hasta ella.',
    cifras: [
      ...(protocolo === 'nada'
        ? []
        : [
            cifra(
              'La tienen',
              cogida.length === 0
                ? 'nadie'
                : cogida.map(({ hilo, modo }) => `${quienEs(hilo)}, para ${modo}`).join('; '),
            ),
          ]),
      ...(protocolo === 'derecha' && derecha !== null
        ? [cifra('Llega hasta', `la ${hasta}, sin contarla`)]
        : []),
    ],
    partes: [],
    relaciones: [
      ...(hijos ?? []).map((hijo) => hacia(hijo, 'Es una de las de debajo.')),
      ...(protocolo === 'derecha' && derecha !== null ? [hacia(derecha, 'Es la de su derecha.')] : []),
    ],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { arbol, hilos } = estado;
  if (id === 'arbol')
    return {
      id,
      padre: null,
      nombre: 'El árbol',
      valor: `${arbol.paginas.length} páginas`,
      explicacion: `En cada página caben ${arbol.caben} claves. En las de arriba, una clave dice desde dónde hay que ir por la derecha.`,
      partes: arbol.paginas.map((pagina) => idDePagina(pagina.id)),
      relaciones: [],
    };
  const hilo = hilos.find((uno) => idDeHilo(uno.id) === id);
  if (hilo !== undefined) return delHilo(estado, hilo);
  const pagina = arbol.paginas.find((una) => idDePagina(una.id) === id);
  return pagina === undefined ? null : deLaPagina(estado, pagina);
}
