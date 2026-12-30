/**
 * El filtro, bit a bit, y lo lleno que está. Debajo, las mil preguntas, cada una un punto, con los falsos positivos en
 * grande. En la escena libre va delante lo que da cada número de sitios que se ha probado, que es lo que se busca.
 */
import { mesaDelFiltro } from '#dominio/instrumentos/ins-falsos-positivos/instrumento.ts';
import { PREGUNTAS, preguntaDe, sitiosDe } from '#dominio/instrumentos/ins-falsos-positivos/filtro.ts';
import {
  falsosDe,
  idDePrueba,
  llenoDe,
  medidasDe,
  PREVISTAS,
  SITIOS_QUE_SE_PRUEBAN,
  tasaEscrita,
  unaDeCada,
  unosDe,
} from '#dominio/instrumentos/ins-falsos-positivos/motor.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-falsos-positivos/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { cuadros, hasta } from './trazos.ts';

type Props = PropsDeVista<typeof mesaDelFiltro>;

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);

const COLUMNAS = 32;
/** Las preguntas, en veinte filas de cincuenta. */
const DE_PREGUNTAS = 50;
const [MINIMO_DE_BITS, MAXIMO_DE_BITS] = [4, 12] as const;

/** De las preguntas de este paso, una que haya engañado al filtro, o si no la última. Es la que se dibuja encima. */
function ejemploDe(estado: Estado, anterior: Estado | null): readonly number[] {
  const { configuracion, preguntadas } = estado;
  const desde = anterior?.preguntadas ?? 0;
  if (preguntadas === 0 || desde >= preguntadas) return [];
  const cual = falsosDe(estado).find((falso) => falso >= desde) ?? preguntadas - 1;
  const suyos = sitiosDe(preguntaDe(cual), medidasDe(configuracion));
  const unos = unosDe(estado);
  // Se miran hasta dar con el primer cero, que ya dice que no.
  const cero = suyos.findIndex((sitio) => !unos.has(sitio));
  return cero < 0 ? suyos : suyos.slice(0, cero + 1);
}

function Filtro({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const { configuracion } = estado;
  const { bits } = medidasDe(configuracion);
  const unos = unosDe(estado);
  const deAntes = anterior === null ? unos : unosDe(anterior);
  const nuevos = [...unos].filter((bit) => !deAntes.has(bit));
  const ejemplo = ejemploDe(estado, anterior);
  // En la libre se guarda sitio para el más grande que se puede poner.
  const filas =
    (configuracion.seGuardan ? MAXIMO_DE_BITS : configuracion.bitsPorClave) * (PREVISTAS / COLUMNAS);
  return (
    <div className="llenar__filtro" {...pieza('filtro')}>
      <svg viewBox={`0 0 ${String(COLUMNAS)} ${String(filas)}`} aria-hidden="true">
        <path className="llenar__cero" d={cuadros(hasta(bits), COLUMNAS, 0.74)} />
        <path className="llenar__uno" d={cuadros(unos, COLUMNAS, 0.82)} />
        <path className="llenar__nuevo" d={cuadros(nuevos, COLUMNAS, 0.9)} />
        {ejemplo.map((sitio, i) => (
          <circle
            key={i}
            cx={(sitio % COLUMNAS) + 0.5}
            cy={Math.floor(sitio / COLUMNAS) + 0.5}
            r={0.95}
            data-cero={si(!unos.has(sitio))}
          />
        ))}
      </svg>
      <p>
        <b data-valor>
          {unos.size} de {bits} a uno
        </b>
      </p>
    </div>
  );
}

function Lleno({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const lleno = llenoDe(estado);
  const medidas: Medidas = { '--lleno': lleno / 100 };
  return (
    <p className="llenar__medidor" style={medidas} {...pieza('lleno')}>
      <i aria-hidden="true" />
      <b data-valor>{lleno} %</b>
    </p>
  );
}

function Preguntas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { configuracion, preguntadas } = estado;
  const falsos = falsosDe(estado);
  const conNo = hasta(preguntadas).filter((cual) => !falsos.includes(cual));
  return (
    <div className="llenar__respuestas">
      <div className="llenar__preguntas" {...pieza('preguntas')}>
        <svg viewBox={`0 0 ${String(DE_PREGUNTAS)} ${String(PREGUNTAS / DE_PREGUNTAS)}`} aria-hidden="true">
          <path className="llenar__por-hacer" d={cuadros(hasta(PREGUNTAS, preguntadas), DE_PREGUNTAS, 0.2)} />
          <path className="llenar__no" d={cuadros(conNo, DE_PREGUNTAS, 0.5)} />
          <path className="llenar__quiza" d={cuadros(falsos, DE_PREGUNTAS, 1)} />
        </svg>
        <p>
          <b data-valor>{preguntadas === 0 ? 'sin preguntar' : `${String(preguntadas)} que no están`}</b>
        </p>
      </div>
      <p className="llenar__dato" {...pieza('quizas')}>
        <span>dice «quizá»</span>
        <b data-valor>{preguntadas === 0 ? '…' : `${String(falsos.length)} de ${String(preguntadas)}`}</b>
      </p>
      <p className="llenar__dato" {...pieza('formula')}>
        <span>la fórmula</span>
        <b data-valor>{preguntadas === 0 ? '…' : tasaEscrita(configuracion)}</b>
      </p>
    </div>
  );
}

/** Lo que da cada número de sitios que se ha probado: de cada cuántas falla una. Cuanto más alta, mejor. */
function Probados({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { configuracion, probados } = estado;
  const numeros = hasta(SITIOS_QUE_SE_PRUEBAN + 1, 1);
  const tope = Math.max(...numeros.map((sitios) => unaDeCada(configuracion, sitios)));
  return (
    <div className="llenar__probados">
      <p>
        Falla una de cada… <span>según los sitios</span>
      </p>
      <div>
        {numeros.map((sitios) => {
          const esta = probados.includes(sitios);
          const una = unaDeCada(configuracion, sitios);
          const medidas: Medidas = { '--mide': esta ? una / tope : 0 };
          return (
            <span
              key={sitios}
              className="llenar__prueba"
              style={medidas}
              data-probado={si(esta)}
              data-puesto={si(sitios === configuracion.sitios)}
              {...pieza(idDePrueba(sitios))}
            >
              <b data-valor>{esta ? una : '·'}</b>
              <i aria-hidden="true" />
              <small>{sitios}</small>
            </span>
          );
        })}
      </div>
    </div>
  );
}

const Vista = ({ estado, anterior, pieza, paso }: Props) => (
  <Dibujo paso={paso}>
    <div className="llenar" data-libre={si(estado.configuracion.seGuardan)}>
      {estado.configuracion.seGuardan && <Probados estado={estado} pieza={pieza} />}
      <div>
        <Filtro estado={estado} anterior={anterior} pieza={pieza} />
        <Lleno estado={estado} pieza={pieza} />
      </div>
      <Preguntas estado={estado} pieza={pieza} />
    </div>
  </Dibujo>
);

export default registrarVista(mesaDelFiltro, {
  Vista,
  acciones: ({ configuracion: { sitios, seGuardan } }): readonly Accion[] =>
    seGuardan
      ? [sitios - 1, sitios + 1]
          .filter((otros) => otros >= 1 && otros <= SITIOS_QUE_SE_PRUEBAN)
          .map((otros): Accion => ({ tipo: 'poner-sitios', sitios: otros }))
      : [],
  ajustes: [
    {
      id: 'bits',
      rotulo: 'Bits por clave',
      ayuda: 'Al cambiarlos se vacía el filtro y se borra lo que se haya probado.',
      clase: 'numero',
      minimo: MINIMO_DE_BITS,
      maximo: MAXIMO_DE_BITS,
      leer: ({ bitsPorClave }) => bitsPorClave,
      poner: (configuracion, bitsPorClave) => ({ ...configuracion, bitsPorClave }),
    },
    {
      id: 'claves',
      rotulo: 'Claves que entran',
      clase: 'elegir',
      opciones: [PREVISTAS, 2 * PREVISTAS, 4 * PREVISTAS].map((claves) => ({
        valor: String(claves),
        rotulo: claves === PREVISTAS ? `las ${String(claves)} previstas` : String(claves),
      })),
      leer: ({ claves }) => String(claves),
      poner: (configuracion, valor) => ({ ...configuracion, claves: Number(valor) }),
    },
  ],
});
