/**
 * La función entera, línea a línea. Arriba, las llamadas. Abajo, las tres limpiezas, que con objetos no están escritas en
 * ningún sitio. Cuando algo falla, por el margen baja el camino hasta la primera limpieza que hace falta, o hasta la
 * salida si nadie limpia.
 *
 * Al pie están las tres cosas que hay que devolver, y cómo acaba cada una.
 */
import { RECURSOS, VERSIONES } from '#dominio/instrumentos/ins-caminos-de-salida/estado.ts';
import type { Estado, Recurso, Version } from '#dominio/instrumentos/ins-caminos-de-salida/estado.ts';
import { mesaDeSalidas } from '#dominio/instrumentos/ins-caminos-de-salida/instrumento.ts';
import {
  limpiezasDe,
  lineasDe,
  llamadaDe,
  porDevolver,
} from '#dominio/instrumentos/ins-caminos-de-salida/programa.ts';
import type { Limpieza, Linea } from '#dominio/instrumentos/ins-caminos-de-salida/programa.ts';
import { idDeRenglon, NOMBRE_DE_VERSION } from '#dominio/instrumentos/ins-caminos-de-salida/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { caminoDe, filasDe } from './camino.ts';
import { NOMBRES, viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeSalidas>;

// — Las marcas ———————————————————————————————————————————————————————————————————————————————————

const TRAZOS = {
  bien: 'M1.5 6.5L4.75 9.75 10.5 2.5',
  mal: 'M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5',
  ahora: 'M3.5 2L9 6 3.5 10',
} as const;

type Como = keyof typeof TRAZOS | 'nada';

const Marca = ({ como }: { readonly como: Como }) => (
  <svg className="salida__marca" viewBox="0 0 12 12" aria-hidden>
    {como !== 'nada' && <path d={TRAZOS[como]} />}
  </svg>
);

const Icono = ({ cual, abierto }: { readonly cual: Recurso; readonly abierto: boolean }) => (
  <svg className="salida__icono" viewBox="0 0 20 16" aria-hidden>
    {cual === 'cerrojo' && (
      <>
        <path d={abierto ? 'M6.5 7V4.5a3.5 3.5 0 0 1 7 0' : 'M6.5 7V5a3.5 3.5 0 0 1 7 0v2'} />
        <rect x="4.5" y="7" width="11" height="8" rx="1" />
      </>
    )}
    {cual === 'bufer' && <path d="M1 5h18v7H1ZM5.5 5v7M10 5v7M14.5 5v7" />}
    {cual === 'archivo' && <path d="M5 1h7l4 4v10H5ZM12 1v4h4" />}
  </svg>
);

// — La función ———————————————————————————————————————————————————————————————————————————————————

const enFila = (fila: number): Medidas => ({ gridRow: fila });

function comoVaLaLinea(estado: Estado, { id }: Linea): Como {
  if (estado.hechas.includes(id)) return 'bien';
  if (estado.salePor === id) return 'mal';
  return llamadaDe(estado) === id ? 'ahora' : 'nada';
}

function comoVaLaLimpieza(estado: Estado, { cual }: Limpieza): Como {
  if (estado.devueltos.includes(cual)) return 'bien';
  return porDevolver(estado)[0] === cual ? 'ahora' : 'nada';
}

const LIMPIA: Readonly<Record<Version, string>> = {
  goto: 'La limpieza, escrita a mano:',
  returns: 'La limpieza, si se llega:',
  objetos: 'Lo que pone el compilador:',
};

function Camino({ estado }: Pick<Props, 'estado'>) {
  const camino = caminoDe(estado);
  if (camino === null) return null;
  const { desde, hasta, deGolpe } = camino;
  const sitio: Medidas = { gridRow: `${desde} / ${hasta + 1}` };
  return <i className="salida__camino" style={sitio} data-de-golpe={deGolpe ? '' : undefined} aria-hidden />;
}

function Funcion({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const filas = filasDe(estado);
  const sinNada = estado.tiene.length === 0;
  return (
    <div className="salida__funcion" {...pieza('funcion')}>
      {lineasDe(estado).map((linea) => (
        <span
          key={linea.id}
          className="salida__linea"
          style={enFila(filas.deLlamada(linea.id))}
          data-como={comoVaLaLinea(estado, linea)}
          {...pieza(idDeRenglon(linea.id))}
        >
          <Marca como={comoVaLaLinea(estado, linea)} />
          <code>{linea.codigo}</code>
          {linea.siFalla !== undefined && <small>{linea.siFalla}</small>}
        </span>
      ))}
      <span className="salida__rotulo" style={enFila(filas.rotulo)}>
        {LIMPIA[estado.version]}
      </span>
      {limpiezasDe(estado).map((limpieza) => (
        <span
          key={limpieza.id}
          className="salida__linea"
          style={enFila(filas.deLimpieza(limpieza.cual))}
          data-como={comoVaLaLimpieza(estado, limpieza)}
          data-sin-escribir={estado.version === 'objetos' ? '' : undefined}
          {...pieza(idDeRenglon(limpieza.id))}
        >
          <Marca como={comoVaLaLimpieza(estado, limpieza)} />
          <code>{limpieza.codigo}</code>
        </span>
      ))}
      <span
        className="salida__puerta"
        style={enFila(filas.salida)}
        data-fuera={estado.fuera ? '' : undefined}
        data-mal={estado.fuera && !sinNada ? '' : undefined}
      >
        <Marca como={estado.fuera ? (sinNada ? 'bien' : 'mal') : 'nada'} />
        fuera de la función
      </span>
      <Camino estado={estado} />
    </div>
  );
}

// — Las tres cosas ———————————————————————————————————————————————————————————————————————————————

function queDice({ devueltos, tiene, fuera }: Estado, cual: Recurso) {
  if (devueltos.includes(cual)) return { como: 'devuelto', dice: 'devuelto' } as const;
  if (!tiene.includes(cual)) return { como: 'sin-pedir', dice: 'sin pedir' } as const;
  return fuera
    ? ({ como: 'se-queda', dice: 'se queda' } as const)
    : ({ como: 'suyo', dice: 'lo tiene' } as const);
}

const Cosas = ({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <div className="salida__cosas">
    {RECURSOS.toReversed().map((cual) => {
      const { como, dice } = queDice(estado, cual);
      return (
        <span key={cual} className="salida__cosa" data-como={como} {...pieza(cual)}>
          <Icono cual={cual} abierto={como === 'sin-pedir' || como === 'devuelto'} />
          <span>{NOMBRES[cual]}</span>
          <b data-valor>{dice}</b>
        </span>
      );
    })}
  </div>
);

const Vista = ({ estado, pieza, paso }: Props) => (
  <Dibujo paso={paso} mira="[data-como='ahora']">
    <Funcion estado={estado} pieza={pieza} />
    <Cosas estado={estado} pieza={pieza} />
  </Dibujo>
);

export default registrarVista(mesaDeSalidas, {
  Vista,
  viajes,
  ajustables: ['tres-maneras'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'version',
      rotulo: 'La función está escrita',
      opciones: VERSIONES.map((valor) => ({ valor, rotulo: NOMBRE_DE_VERSION[valor] })),
      leer: ({ version }) => version,
      poner: (configuracion, valor) => ({
        ...configuracion,
        version: VERSIONES.find((una) => una === valor) ?? configuracion.version,
      }),
    },
  ],
});
