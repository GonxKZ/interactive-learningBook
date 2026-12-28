/**
 * La memoria de izquierda a derecha, con una regla de bytes debajo. En un producto las partes van una al lado de otra. En
 * una suma, cada alternativa tiene su propia vía y todas empiezan en el byte 0, así que se ve lo que comparten. Lo que no
 * guarda nada va rayado.
 *
 * Debajo hay una línea por trozo, que es lo que se toca. Un `char` es un byte, y en la barra no habría dedo que lo acertara.
 */
import { FORMAS, TIPOS } from '#dominio/instrumentos/ins-tamanos-de-sumas-y-productos/estado.ts';
import type {
  Configuracion,
  Estado,
  Trozo,
} from '#dominio/instrumentos/ins-tamanos-de-sumas-y-productos/estado.ts';
import {
  disposicionDe,
  escribir,
  tamanoDe,
  yaPuestos,
} from '#dominio/instrumentos/ins-tamanos-de-sumas-y-productos/disposicion.ts';
import { mesaDeTamanos } from '#dominio/instrumentos/ins-tamanos-de-sumas-y-productos/instrumento.ts';
import { idDeTrozo } from '#dominio/instrumentos/ins-tamanos-de-sumas-y-productos/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDeTamanos>;

const LETRAS = 'abc';

const enSuma = ({ forma }: Pick<Estado, 'forma'>): boolean => forma === 'variant' || forma === 'optional';

/** Las vías: una sola en un producto, y en una suma, una por alternativa. */
const viasDe = (estado: Estado): number =>
  enSuma(estado) ? disposicionDe(estado).filter(({ clase }) => clase === 'parte').length : 1;

// — La barra —————————————————————————————————————————————————————————————————————————————————————

/** Lo que va en la barra por un trozo: él mismo y, si lo hay, el hueco que deja delante. */
function EnLaBarra({
  estado,
  trozo,
  senalado,
  nuevo,
}: {
  readonly estado: Estado;
  readonly trozo: Trozo;
  readonly senalado: boolean;
  readonly nuevo: boolean;
}) {
  const vias = viasDe(estado);
  const via = trozo.clase === 'parte' && enSuma(estado) ? String(trozo.cual + 1) : `1 / ${vias + 1}`;
  const en = (desde: number, mide: number): Medidas => ({ '--desde': desde, '--mide': mide, gridRow: via });
  const hueco = trozo.clase === 'parte' ? trozo.salta : 0;
  return (
    <>
      {hueco > 0 && <i className="tamano__trozo" style={en(trozo.desde - hueco, hueco)} data-clase="final" />}
      {trozo.mide > 0 && (
        <i
          className="tamano__trozo"
          style={en(trozo.desde, trozo.mide)}
          data-clase={trozo.clase}
          data-nuevo={nuevo ? '' : undefined}
          data-senalado={senalado ? '' : undefined}
        >
          {trozo.clase === 'parte' && <b>{LETRAS.charAt(trozo.cual)}</b>}
        </i>
      )}
    </>
  );
}

function Barra({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const puestos = yaPuestos(estado);
  const total = tamanoDe(estado);
  const acabado = estado.puestos === disposicionDe(estado).length;
  const marcas = Array.from({ length: Math.floor(estado.escala / 8) + 1 }, (_, i) => i * 8);
  const medidas: Medidas = { '--escala': estado.escala, '--vias': viasDe(estado), '--total': total };
  return (
    <div className="tamano__barra" style={medidas} aria-hidden>
      <div className="tamano__vias">
        {puestos.map((trozo, i) => {
          const suya = pieza(idDeTrozo(trozo));
          return (
            <EnLaBarra
              key={idDeTrozo(trozo)}
              estado={estado}
              trozo={trozo}
              nuevo={i === puestos.length - 1}
              senalado={suya['data-senalada'] !== undefined || suya['data-elegida'] !== undefined}
            />
          );
        })}
        {acabado && <i className="tamano__marco" />}
      </div>
      <div className="tamano__regla">
        {marcas.map((byte) => {
          const sitio: Medidas = { '--desde': byte };
          return (
            <small key={byte} style={sitio}>
              {byte}
            </small>
          );
        })}
      </div>
    </div>
  );
}

// — Los trozos ———————————————————————————————————————————————————————————————————————————————————

const comoSeLlama = (trozo: Trozo): string => {
  switch (trozo.clase) {
    case 'parte':
      return trozo.tipo;
    case 'indice':
      return 'el índice';
    case 'bandera':
      return 'si hay algo';
    case 'final':
      return 'el relleno del final';
  }
};

const dondeEsta = ({ desde, mide }: Trozo): string =>
  mide === 0 ? 'nada' : mide === 1 ? `byte ${desde}` : `bytes ${desde} a ${desde + mide - 1}`;

function Trozos({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="tamano__trozos">
      {disposicionDe(estado).map((trozo, i) => {
        const puesto = i < estado.puestos;
        return (
          <span
            key={idDeTrozo(trozo)}
            className="tamano__linea"
            data-puesto={puesto ? '' : undefined}
            data-ahora={i === estado.puestos - 1 ? '' : undefined}
            {...pieza(idDeTrozo(trozo))}
          >
            <i className="tamano__muestra" data-clase={trozo.clase} aria-hidden>
              {trozo.clase === 'parte' && LETRAS.charAt(trozo.cual)}
            </i>
            <span>{comoSeLlama(trozo)}</span>
            <span className="tamano__sitio">
              <b data-callado aria-hidden>
                {dondeEsta(trozo)}
              </b>
              <b data-valor>{puesto ? dondeEsta(trozo) : 'por poner'}</b>
            </span>
          </span>
        );
      })}
    </div>
  );
}

function Vista({ estado, pieza, paso }: Props) {
  const acabado = estado.puestos === disposicionDe(estado).length;
  return (
    <Dibujo paso={paso} mira="[data-ahora]">
      <div className="tamano" {...pieza('memoria')}>
        <p className="tamano__titulo">
          <code>{escribir(estado)}</code>
          <span data-callado={acabado ? undefined : ''}>
            {' '}
            mide{'\u00A0'}
            {tamanoDe(estado)}
          </span>
        </p>
        <Barra estado={estado} pieza={pieza} />
        <Trozos estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

// — Los ajustes ——————————————————————————————————————————————————————————————————————————————————

/** Con el tamaño que tenga, que la barra se vea entera. */
const conSuEscala = (configuracion: Omit<Configuracion, 'escala'>): Configuracion => ({
  ...configuracion,
  escala: Math.max(16, Math.ceil(tamanoDe(configuracion) / 8) * 8),
});

const NINGUNA = 'ninguna';

const parte = (lugar: number, rotulo: string): Ajuste<Configuracion> => ({
  clase: 'elegir',
  id: `parte-${lugar + 1}`,
  rotulo,
  opciones: [
    ...TIPOS.map((valor) => ({ valor, rotulo: `\`${valor}\`` })),
    ...(lugar === 0 ? [] : [{ valor: NINGUNA, rotulo: 'ninguna' }]),
  ],
  disponible: ({ forma }) => lugar === 0 || forma !== 'optional',
  leer: ({ partes }) => partes[lugar] ?? NINGUNA,
  poner: (configuracion, valor) => {
    const tipo = TIPOS.find((uno) => uno === valor);
    const { partes } = configuracion;
    return conSuEscala({
      ...configuracion,
      partes:
        tipo === undefined
          ? partes.slice(0, lugar)
          : [...partes.slice(0, lugar), tipo, ...partes.slice(lugar + 1)],
    });
  },
});

export default registrarVista(mesaDeTamanos, {
  Vista,
  ajustables: ['elige-las-partes'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'forma',
      rotulo: 'Se juntan en',
      opciones: FORMAS.map((valor) => ({ valor, rotulo: `\`${valor}\`` })),
      leer: ({ forma }) => forma,
      poner: (configuracion, valor) =>
        conSuEscala({
          ...configuracion,
          forma: FORMAS.find((una) => una === valor) ?? configuracion.forma,
        }),
    },
    parte(0, 'La primera parte'),
    parte(1, 'La segunda'),
    parte(2, 'La tercera'),
  ],
});
