/**
 * Siete renglones, uno por lenguaje, y tres paradas: lo que se escribe, el código que sale y las pilas en marcha. Los dos
 * tipos son dos etiquetas de papel. En cada parada siguen pegadas, se han caído o cuelgan de un hilo.
 */
import type { CSSProperties, ReactNode } from 'react';
import { mesaDeLosGenericos } from '#dominio/instrumentos/ins-tabla-de-genericos/instrumento.ts';
import {
  DE,
  LENGUAJES,
  TIPOS,
  funcionesPara,
  llevaElTipo,
} from '#dominio/instrumentos/ins-tabla-de-genericos/lenguajes.ts';
import type {
  Lenguaje,
  Mirada,
  Pareja,
  Tipo,
} from '#dominio/instrumentos/ins-tabla-de-genericos/lenguajes.ts';
import type { Accion, Configuracion } from '#dominio/instrumentos/ins-tabla-de-genericos/motor.ts';
import { haLlegadoA } from '#dominio/instrumentos/ins-tabla-de-genericos/piezas.ts';
import { AL_USARLO } from '#dominio/instrumentos/ins-tabla-de-genericos/relato.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLosGenericos>;
type DeUnLenguaje = Pick<Props, 'estado' | 'pieza' | 'sucesos'> & { readonly lenguaje: Lenguaje };

type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;
/** Medidas del dibujo que usa la hoja de estilos. */
const conMedidas = (medidas: Medidas): Medidas => medidas;

const PUESTOS = [0, 1] as const;
type Puesto = (typeof PUESTOS)[number];

/** El tipo, en una etiqueta. La primera va a tinta llena y la segunda, en hueco. */
function Etiqueta({
  lenguaje,
  pareja,
  puesto,
  nota = false,
}: {
  readonly lenguaje: Lenguaje;
  readonly pareja: Pareja;
  readonly puesto: Puesto;
  readonly nota?: boolean;
}) {
  return (
    <span className="tipos__etiqueta" data-puesto={puesto} data-nota={nota ? '' : undefined}>
      {DE[lenguaje].tipos[pareja[puesto]]}
    </span>
  );
}

const LO_MIRA: Readonly<Record<Mirada, string>> = {
  todo: 'lo mira',
  'a-medias': 'a medias',
  nada: 'no lo mira',
};

function Fuente({ estado, lenguaje, pieza }: DeUnLenguaje) {
  return (
    <span className="tipos__parada" data-parada="fuente" {...pieza(`${lenguaje}/fuente`)}>
      {PUESTOS.map((puesto) => (
        <span key={puesto} className="tipos__hoja">
          <Etiqueta lenguaje={lenguaje} pareja={estado.pareja} puesto={puesto} />
        </span>
      ))}
    </span>
  );
}

/** Unas rayas en lugar de las instrucciones. */
const Renglones = () => <span className="tipos__renglones" aria-hidden="true" />;

function Codigo({ estado, lenguaje, pieza, sucesos }: DeUnLenguaje) {
  const { pareja } = estado;
  const cuantas = funcionesPara(lenguaje, pareja);
  const conTipo = (puesto: Puesto): boolean => llevaElTipo(lenguaje, pareja[puesto]);
  const { enSuLugar } = DE[lenguaje];
  const caen = sucesos.some(({ tipo }) => tipo === 'codigo')
    ? PUESTOS.filter((puesto) => !conTipo(puesto))
    : [];
  return (
    <span className="tipos__parada" data-parada="codigo" {...pieza(`${lenguaje}/codigo`)}>
      {PUESTOS.slice(0, cuantas).map((puesto) => (
        <span key={puesto} className="tipos__hoja" data-codigo="">
          {conTipo(puesto) ? (
            <Etiqueta lenguaje={lenguaje} pareja={pareja} puesto={puesto} />
          ) : (
            enSuLugar !== null && <small>{enSuLugar}</small>
          )}
          <Renglones />
        </span>
      ))}
      {caen.length > 0 && (
        <span className="tipos__caidas" aria-hidden="true">
          {caen.map((puesto) => (
            <Etiqueta key={puesto} lenguaje={lenguaje} pareja={pareja} puesto={puesto} />
          ))}
        </span>
      )}
    </span>
  );
}

/** Dos o tres datos en fila: lo que hay dentro de una pila. */
const Datos = ({ children }: { readonly children?: ReactNode }) => (
  <span className="tipos__datos">
    <i aria-hidden="true" />
    <i aria-hidden="true" />
    {children}
  </span>
);

function Pilas({ estado, lenguaje, pieza }: DeUnLenguaje) {
  const { rastro, aduana } = DE[lenguaje];
  const dentro = haLlegadoA(estado, 'colado') && aduana !== 'no-pasa';
  const alUsarlo = haLlegadoA(estado, 'usado') ? AL_USARLO[lenguaje] : undefined;
  const ficha = alUsarlo === 'TypeError' ? 'error' : alUsarlo;
  return (
    <span className="tipos__parada" data-parada="pilas" {...pieza(`${lenguaje}/pilas`)}>
      {PUESTOS.map((puesto) => (
        <span key={puesto} className="tipos__pila">
          <Datos>
            {puesto === 0 && dentro && (
              <b className="tipos__intruso" {...pieza(`${lenguaje}/intruso`)}>
                {ficha ?? 'nueve'}
              </b>
            )}
          </Datos>
          {(rastro === 'en-la-pila' || rastro === 'en-una-nota') && (
            <Etiqueta
              lenguaje={lenguaje}
              pareja={estado.pareja}
              puesto={puesto}
              nota={rastro === 'en-una-nota'}
            />
          )}
        </span>
      ))}
    </span>
  );
}

function Renglon(props: DeUnLenguaje) {
  const { estado, lenguaje, pieza } = props;
  const { nombre, mirada, aduana } = DE[lenguaje];
  const parado = haLlegadoA(estado, 'colado') && aduana === 'no-pasa';
  return (
    <div className="tipos__renglon" {...pieza(lenguaje)}>
      <span className="tipos__nombre">
        <b>{nombre}</b>
        {parado ? (
          <b className="tipos__intruso" data-parado="" {...pieza(`${lenguaje}/intruso`)}>
            nueve
          </b>
        ) : (
          <small>{haLlegadoA(estado, 'mirada') ? LO_MIRA[mirada] : '\u00A0'}</small>
        )}
      </span>
      <Fuente {...props} />
      {haLlegadoA(estado, 'codigo') && <Codigo {...props} />}
      {haLlegadoA(estado, 'en-marcha') && <Pilas {...props} />}
    </div>
  );
}

function Vista({ estado, sucesos, paso, pieza }: Props) {
  return (
    <div
      className="tipos banco__desliza"
      data-llega={sucesos[0]?.tipo}
      style={conMedidas({ '--llega-en': paso })}
    >
      <div className="tipos__cabecera" aria-hidden="true">
        <span />
        <span>se escribe</span>
        <span>el código</span>
        <span>en marcha</span>
      </div>
      {LENGUAJES.map((lenguaje) => (
        <Renglon key={lenguaje} lenguaje={lenguaje} estado={estado} pieza={pieza} sucesos={sucesos} />
      ))}
    </div>
  );
}

const ROTULO: Readonly<Record<Tipo, string>> = {
  entero: 'Un entero',
  decimal: 'Un decimal',
  texto: 'Un texto',
  persona: 'Una persona, que es una clase',
};
const opciones = TIPOS.map((tipo) => ({ valor: tipo, rotulo: ROTULO[tipo] }));
const tipoDe = (valor: string, siNo: Tipo): Tipo => TIPOS.find((tipo) => tipo === valor) ?? siNo;
const conPareja = (antes: Configuracion, pareja: Pareja): Configuracion => ({ ...antes, pareja });

export default registrarVista(mesaDeLosGenericos, {
  Vista,
  ajustes: [
    {
      clase: 'elegir',
      id: 'primero',
      rotulo: 'La primera pila',
      opciones,
      leer: ({ pareja }) => pareja[0],
      poner: (antes, valor) => conPareja(antes, [tipoDe(valor, antes.pareja[0]), antes.pareja[1]]),
    },
    {
      clase: 'elegir',
      id: 'segundo',
      rotulo: 'La segunda',
      opciones,
      leer: ({ pareja }) => pareja[1],
      poner: (antes, valor) => conPareja(antes, [antes.pareja[0], tipoDe(valor, antes.pareja[1])]),
    },
  ],
  acciones: (estado): readonly Accion[] =>
    mesaDeLosGenericos.motor.reducir(estado, { tipo: 'colar' }).sucesos.some(({ tipo }) => tipo === 'colado')
      ? [{ tipo: 'colar' }]
      : [],
});
