/**
 * Arriba, la clase con lo que se ha declarado. Debajo, seis líneas de un programa, una por función especial. Al mirar cada
 * una se ve quién ha puesto la función que hace falta: quien escribe la clase, con una pluma, o el compilador, con una
 * rueda. Si está eliminada va tachada, y si no está queda el hueco.
 *
 * Cuando falta un movimiento, por el margen sube una flecha a la copia que se usa en su lugar.
 */
import { ESPECIALES, FUNCIONES } from '#dominio/instrumentos/ins-miembros-especiales-implicitos/estado.ts';
import type {
  Configuracion,
  Especial,
  Funcion,
  Quien,
} from '#dominio/instrumentos/ins-miembros-especiales-implicitos/estado.ts';
import { mesaDeMiembros } from '#dominio/instrumentos/ins-miembros-especiales-implicitos/instrumento.ts';
import { PASA } from '#dominio/instrumentos/ins-miembros-especiales-implicitos/piezas.ts';
import {
  enSuLugar,
  loQuePasa,
  quienPone,
} from '#dominio/instrumentos/ins-miembros-especiales-implicitos/reglas.ts';
import {
  DECLARACION,
  idDeFuncion,
  LINEA,
  NOMBRES,
} from '#dominio/instrumentos/ins-miembros-especiales-implicitos/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDeMiembros>;

const TRAZOS: Readonly<Record<Quien, string>> = {
  tu: 'M3 13l1-4 7-7 3 3-7 7ZM9.5 3.5l3 3',
  compilador:
    'M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4M8 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
  eliminada: 'M3.5 3.5l9 9M12.5 3.5l-9 9',
  'no-esta': 'M8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3Z',
};

const Marca = ({ quien }: { readonly quien: Quien | null }) => (
  <svg className="miembros__marca" data-quien={quien ?? undefined} viewBox="0 0 16 16" aria-hidden>
    {quien !== null && <path d={TRAZOS[quien]} />}
  </svg>
);

const enCodigo = (declaradas: readonly Funcion[]): string =>
  [
    'struct Estela {',
    ...(declaradas.length === 0 ? ['    // ninguna'] : declaradas.map((cual) => `    ${DECLARACION[cual]}`)),
    '};',
  ].join('\n');

/** Donde se eligen las funciones, guarda sitio para las siete y no se mueve lo de debajo. */
const Clase = ({ estado, escena, pieza }: Pick<Props, 'estado' | 'escena' | 'pieza'>) => (
  <div className="miembros__clase" {...pieza('clase')}>
    {escena === 'declara-tu' && (
      <code data-callado aria-hidden>
        {enCodigo(FUNCIONES)}
      </code>
    )}
    <code>{enCodigo(estado.declaradas)}</code>
  </div>
);

/** Quién la pone. Si falta y se usa otra, lo dice la flecha. */
function dice(funcion: Especial, quien: Quien): string {
  const femenina = funcion.startsWith('asigna');
  switch (quien) {
    case 'tu':
      return femenina ? 'la has declarado tú' : 'lo has declarado tú';
    case 'compilador':
      return femenina ? 'la pone el compilador' : 'lo pone el compilador';
    case 'eliminada':
      return femenina ? 'eliminada' : 'eliminado';
    case 'no-esta':
      return 'no está';
  }
}

function Lineas({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { declaradas, miradas } = estado;
  return (
    <div className="miembros__lineas">
      {ESPECIALES.map((funcion, i) => {
        const mirada = i < miradas;
        const pasa = loQuePasa(funcion, declaradas);
        const quien = quienPone(funcion, declaradas);
        const sitio: Medidas = { gridRow: i + 1 };
        return (
          <div
            key={funcion}
            className="miembros__fila"
            style={sitio}
            data-mirada={mirada ? '' : undefined}
            data-ahora={i === miradas - 1 ? '' : undefined}
            data-pasa={mirada ? pasa : undefined}
            {...pieza(idDeFuncion(funcion))}
          >
            <Marca quien={mirada ? quien : null} />
            <code>{LINEA[funcion]}</code>
            <b data-valor>{mirada ? PASA[pasa] : '?'}</b>
            <small>{mirada ? dice(funcion, quien) : NOMBRES[funcion]}</small>
          </div>
        );
      })}
      {ESPECIALES.map((funcion, i) => {
        const otra = i < miradas ? enSuLugar(funcion, declaradas) : null;
        if (otra === null) return null;
        const medidas: Medidas = {
          gridRow: `${ESPECIALES.indexOf(otra) + 1} / ${i + 2}`,
          '--via': funcion === 'mueve' ? 0 : 1,
        };
        return (
          <i
            key={funcion}
            className="miembros__flecha"
            style={medidas}
            aria-hidden
            {...relacion(idDeFuncion(funcion), idDeFuncion(otra))}
          />
        );
      })}
    </div>
  );
}

const Vista = ({ estado, escena, pieza, relacion, paso }: Props) => (
  <Dibujo paso={paso} mira="[data-ahora]">
    <div className="miembros">
      <Clase estado={estado} escena={escena} pieza={pieza} />
      <Lineas estado={estado} pieza={pieza} relacion={relacion} />
    </div>
  </Dibujo>
);

const ajustes: readonly Ajuste<Configuracion>[] = FUNCIONES.map((funcion) => ({
  clase: 'activar',
  id: funcion,
  rotulo: `${NOMBRES[funcion].charAt(0).toUpperCase()}${NOMBRES[funcion].slice(1)}`,
  leer: ({ declaradas }) => declaradas.includes(funcion),
  poner: ({ declaradas }, valor) => ({
    declaradas: FUNCIONES.filter((una) => (una === funcion ? valor : declaradas.includes(una))),
  }),
}));

export default registrarVista(mesaDeMiembros, { Vista, ajustes, ajustables: ['declara-tu'] });
