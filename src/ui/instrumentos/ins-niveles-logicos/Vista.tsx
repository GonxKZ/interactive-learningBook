/**
 * Un mensaje que cruza un cable con ruido. Cada cifra tiene su columna, y en ella se ve subir y bajar su tensión de un
 * tramo al siguiente, con las zonas en las que se lee una cosa u otra detrás. Debajo va el cable, doblado para que quepa.
 */
import { TENSIONES } from '#dominio/circuitos/conduccion.ts';
import { voltios } from '#dominio/circuitos/tension.ts';
import { mesaDeNiveles } from '#dominio/instrumentos/ins-niveles-logicos/instrumento.ts';
import { recibido } from '#dominio/instrumentos/ins-niveles-logicos/motor.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-niveles-logicos/motor.ts';
import { emitir, zonasDe } from '#dominio/instrumentos/ins-niveles-logicos/niveles.ts';
import type { Zona } from '#dominio/instrumentos/ins-niveles-logicos/niveles.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo, Frase } from '../formas/Dibujo.tsx';
import { alcanceDe, comoLlega, cruzados, EN_CADA_VUELTA, lugarDe, trazaDe } from './recorrido.ts';

type Props = PropsDeVista<typeof mesaDeNiveles>;

const parte = (mv: number): number => mv / TENSIONES.vdd;
const deAhiAAhi = ({ desde, hasta }: { readonly desde: number; readonly hasta: number }): Medidas => ({
  '--desde': parte(desde),
  '--alto': parte(hasta - desde),
});

/** Las que recorren todas las columnas: en qué zona cae una tensión, y qué se lee en ella. */
function Zonas({ zonas }: { readonly zonas: readonly Zona[] }) {
  return zonas.map(({ simbolo, desde, hasta }) => (
    <span
      key={desde}
      className="niveles__zona"
      data-prohibida={simbolo === null ? '' : undefined}
      style={deAhiAAhi({ desde, hasta: Math.min(TENSIONES.vdd, hasta + 1) })}
    >
      {simbolo === null ? (
        <>
          <small>{voltios(hasta + 1)}</small>
          <small>{voltios(desde - 1)}</small>
        </>
      ) : (
        <b>{simbolo}</b>
      )}
    </span>
  ));
}

interface PropsDeCifra extends Pick<Props, 'estado' | 'pieza'> {
  readonly lugar: number;
  readonly enviado: number;
  readonly mal: boolean;
}

/** Una cifra: por dónde ha ido su tensión, dónde está ahora y hasta dónde la puede llevar el tramo siguiente. */
function Cifra({ estado, lugar, enviado, mal, pieza }: PropsDeCifra) {
  const alcance = alcanceDe(estado, lugar);
  const llega = estado.recorrido.at(-1)?.[lugar]?.llega ?? 0;
  // La primera columna es la de los números del eje.
  const medidas: Medidas = {
    gridColumn: lugar + 2,
    '--x': cruzados(estado) / estado.tramos,
    '--y': parte(llega),
  };
  const suSitio: Medidas = { '--y': parte(emitir(estado.niveles, enviado)) };
  return (
    <span className="niveles__cifra" style={medidas} {...pieza(`cifra-${lugar + 1}`)}>
      <i className="niveles__escrita" style={suSitio} />
      {alcance !== null && estado.ruido > 0 && <i className="niveles__alcance" style={deAhiAAhi(alcance)} />}
      <svg viewBox={`0 0 ${estado.tramos} ${TENSIONES.vdd}`} preserveAspectRatio="none">
        <path d={trazaDe(estado, lugar)} />
      </svg>
      <i className="niveles__ahora" data-mal={mal ? '' : undefined} />
    </span>
  );
}

/** Si al final de un tramo hay una puerta. En los ya cruzados se nota en que alguna cifra salió cambiada. */
const tienePuerta = ({ recorrido, puertas, sinReparar }: Estado, numero: number): boolean =>
  recorrido[numero]?.some(({ llega, sale }) => llega !== sale) === true ||
  (puertas && (recorrido[numero] === undefined || !sinReparar));

function Cable({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { tramos, ruido } = estado;
  const medidas: Medidas = { '--vueltas': Math.ceil(tramos / EN_CADA_VUELTA) };
  return (
    <div className="niveles__cable" style={medidas} {...pieza('cable')}>
      <p className="formas__titulo">Ruido de cada tramo: hasta {voltios(ruido)}</p>
      <div className="niveles__tramos banco__desliza">
        {Array.from({ length: tramos }, (_, i) => i + 1).map((numero) => {
          const { fila, columna, haciaAtras, dobla } = lugarDe(numero, tramos);
          return (
            <span
              key={numero}
              className="niveles__tramo"
              data-cruzado={numero <= cruzados(estado) ? '' : undefined}
              data-atras={haciaAtras ? '' : undefined}
              data-dobla={dobla ? '' : undefined}
              style={{ gridRow: fila, gridColumn: columna }}
              {...pieza(`tramo-${numero}`)}
            >
              {tienePuerta(estado, numero) && (
                <svg viewBox="0 0 14 16">
                  <path d="M1.5 1.5 12.5 8 1.5 14.5Z" />
                </svg>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Vista({ estado, paso, pieza }: Props) {
  const { mensaje, niveles, tramos } = estado;
  const leidas = recibido(estado);
  const vueltas = Math.ceil(tramos / EN_CADA_VUELTA);
  const medidas: Medidas = { '--cifras': mensaje.length, '--vueltas': vueltas };
  return (
    <div className="niveles" style={medidas}>
      <Dibujo paso={paso}>
        <div className="niveles__columnas banco__desliza">
          <p className="niveles__fila" {...pieza('emisor')}>
            <span>Sale</span>
            {mensaje.map((simbolo, lugar) => (
              <b key={`enviada-${lugar + 1}`}>{simbolo}</b>
            ))}
          </p>
          <div className="niveles__tensiones">
            <Zonas zonas={zonasDe(niveles)} />
            {mensaje.map((enviado, lugar) => (
              <Cifra
                key={`cifra-${lugar + 1}`}
                estado={estado}
                lugar={lugar}
                enviado={enviado}
                mal={leidas[lugar] !== enviado}
                pieza={pieza}
              />
            ))}
          </div>
          <p className="niveles__fila" {...pieza('receptor')}>
            <span>Llega</span>
            {leidas.map((leida, lugar) => (
              <b
                key={`leida-${lugar + 1}`}
                className="formas-caja"
                data-marca={leida === mensaje[lugar] ? undefined : 'mal'}
              >
                {leida ?? 'x'}
              </b>
            ))}
          </p>
        </div>
        <Frase>{comoLlega(estado)}</Frase>
        <Cable estado={estado} pieza={pieza} />
      </Dibujo>
    </div>
  );
}

export default registrarVista(mesaDeNiveles, {
  Vista,
  viajes: ({ sucesos, anterior }) =>
    sucesos.flatMap((suceso) =>
      suceso.tipo === 'cruza'
        ? [
            {
              desde: suceso.tramo === 1 ? 'emisor' : `tramo-${suceso.tramo - 1}`,
              hacia: `tramo-${suceso.tramo}`,
              que: recibido(anterior)
                .map((leida) => leida ?? 'x')
                .join(''),
            },
          ]
        : [],
    ),
  acciones: (estado): readonly Accion[] =>
    cruzados(estado) < estado.tramos ? [{ tipo: 'puertas', hay: !estado.puertas }] : [],
  ajustables: ['fuera-del-margen'],
  ajustes: [
    {
      clase: 'numero',
      id: 'ruido',
      rotulo: 'El ruido',
      ayuda: 'Lo que puede sumar o quitar cada tramo, como mucho.',
      minimo: 0,
      maximo: 1500,
      salto: 100,
      escribir: voltios,
      leer: ({ ruido }) => ruido,
      poner: (configuracion, ruido) => ({ ...configuracion, ruido }),
    },
    {
      clase: 'activar',
      id: 'puertas',
      rotulo: 'Una puerta al final de cada tramo',
      leer: ({ puertas }) => puertas,
      poner: (configuracion, puertas) => ({ ...configuracion, puertas }),
    },
  ],
});
