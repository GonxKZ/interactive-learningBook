/**
 * El texto a la izquierda, letra a letra, y a su derecha los bytes de cada una en los tres lenguajes. Cuando llega una
 * que no cabe se ensanchan todas las de su columna. El corte es una raya, y cae en un sitio distinto en cada una.
 */
import { Fragment } from 'react';
import { cortar, guardar, LENGUAJES } from '#dominio/instrumentos/ins-unidades-de-codigo/guardar.ts';
import type {
  Corte,
  Guardado,
  Lenguaje,
  Letra,
} from '#dominio/instrumentos/ins-unidades-de-codigo/guardar.ts';
import { mesaDeLasUnidades } from '#dominio/instrumentos/ins-unidades-de-codigo/instrumento.ts';
import { otrosCortes } from '#dominio/instrumentos/ins-unidades-de-codigo/motor.ts';
import {
  idDeLetra,
  idDeRespuesta,
  idGuardada,
  llegadas,
  RESPUESTAS,
} from '#dominio/instrumentos/ins-unidades-de-codigo/piezas.ts';
import type { Estado, Respuesta } from '#dominio/instrumentos/ins-unidades-de-codigo/piezas.ts';
import {
  enHexadecimal,
  escribir,
  leer,
  loQueDa,
  MAXIMO_DE_LETRAS,
  NOMBRES,
} from '#dominio/instrumentos/ins-unidades-de-codigo/textos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';

type Props = PropsDeVista<typeof mesaDeLasUnidades>;
type ConPieza = Pick<Props, 'estado' | 'pieza'>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** En una columna estrecha no hay sitio para más que esto. El resto está en la ficha. */
const CODIFICACION: Readonly<Record<Lenguaje, (guardado: Guardado) => string>> = {
  java: ({ ancho }) => (ancho === 1 ? 'Latin-1' : 'UTF-16'),
  python: ({ ancho }) => (ancho === 1 ? 'a 1 byte' : `a ${ancho} bytes`),
  rust: () => 'UTF-8',
};

const CLAVE = '𝄞';

/** La clave de sol, que en muchos ordenadores no está en ninguna letra. */
function Clave() {
  return (
    <svg viewBox="0 0 20 44" aria-hidden="true">
      <path d="M10.4 27.4c-2 .2-3.6-1.1-3.6-3.1c0-2.4 2-4 4.3-4c3 0 5.1 2.3 5.1 5.2c0 3.4-2.7 5.7-6.1 5.7c-4.4 0-7.4-3.2-7.4-7.1c0-6.3 9.6-9.7 9.6-16.4c0-2.6-.8-4.3-2-4.3c-2 0-3.3 3.7-3.3 6.8c0 3 3.7 19.2 4.3 24.8c.3 3-1.3 4.9-3.4 4.9c-1.8 0-3-1-3.1-2.5" />
    </svg>
  );
}

/** Un texto, con sus claves dibujadas. */
function Escrito({ texto }: { readonly texto: string }) {
  return texto.split(CLAVE).map((trozo, lugar) => (
    <Fragment key={lugar}>
      {lugar > 0 && <Clave />}
      {trozo}
    </Fragment>
  ));
}

/** El dibujo de una letra. Una marca necesita algo debajo, y lo que no se ve lleva una señal en su sitio. */
function Dibujo({ punto }: { readonly punto: number }) {
  const letra = escribir([punto]);
  if (letra === CLAVE)
    return (
      <b>
        <Clave />
      </b>
    );
  if (/\p{M}/u.test(letra)) return <b>◌{letra}</b>;
  return /[\p{C}\p{Z}]/u.test(letra) ? <b data-invisible="" /> : <b>{letra}</b>;
}

function Bytes({
  letra: { posicion, unidades },
  hasta,
}: {
  readonly letra: Letra;
  readonly hasta: number | null;
}) {
  const ancho = unidades[0]?.length ?? 1;
  const bytes = unidades.flat();
  // Los ceros del final solo están para que todas las letras midan lo mismo.
  const ultimo = Math.max(
    0,
    bytes.findLastIndex((byte) => byte !== 0),
  );
  const fuera = (lugar: number): boolean => hasta !== null && posicion + Math.floor(lugar / ancho) >= hasta;
  return (
    <span className="unidades__bytes">
      {bytes.map((byte, lugar) => (
        <i
          key={lugar}
          data-sobra={si(lugar > ultimo)}
          data-otra={si(ancho === 2 && lugar === 2)}
          data-fuera={si(fuera(lugar))}
          data-raya={si(lugar > 0 && fuera(lugar) && !fuera(lugar - 1))}
        >
          {enHexadecimal(byte)}
        </i>
      ))}
    </span>
  );
}

interface Columna {
  readonly lenguaje: Lenguaje;
  readonly guardado: Guardado;
  readonly corte: Corte | null;
}

function Guardada({
  lenguaje,
  guardado: { letras },
  corte,
  hasta,
  lugar,
  pieza,
}: Columna & Pick<Props, 'pieza'> & { readonly hasta: number | null; readonly lugar: number }) {
  const letra = letras[lugar];
  if (letra === undefined) return <span className="unidades__hueco" aria-hidden="true" />;
  // Si no parte ninguna letra, la raya va debajo de la última que queda.
  const debajo = corte?.partida === null && lugar === corte.enteras - 1 && lugar < letras.length - 1;
  return (
    <span
      className="unidades__guardada"
      data-raya={si(debajo)}
      data-mal={si(lenguaje === 'rust' && corte?.partida === lugar)}
      {...pieza(idGuardada(lenguaje, lugar))}
    >
      <small className="unidades__quien">{NOMBRES[lenguaje]}</small>
      <span className="unidades__posicion">{letra.posicion}</span>
      <Bytes letra={letra} hasta={hasta} />
    </span>
  );
}

function Letras({ estado, anterior, pieza }: ConPieza & Pick<Props, 'anterior'>) {
  const { puntos, escritas, corte: hasta } = estado;
  const columnas = LENGUAJES.map((lenguaje): Columna => {
    const guardado = guardar(lenguaje, llegadas(estado));
    return { lenguaje, guardado, corte: hasta === null ? null : cortar(guardado, hasta) };
  });
  const nueva = anterior !== null && anterior.escritas < escritas ? escritas - 1 : -1;
  return (
    <div className="unidades__letras banco__desliza">
      {puntos.map((punto, lugar) => (
        <div key={lugar} className="unidades__fila" data-nueva={si(lugar === nueva)}>
          <span className="unidades__letra" {...pieza(idDeLetra(lugar))}>
            <Dibujo punto={punto} />
            <code data-valor>{enHexadecimal(punto)}</code>
          </span>
          {columnas.map((columna) => (
            <Guardada key={columna.lenguaje} {...columna} hasta={hasta} lugar={lugar} pieza={pieza} />
          ))}
        </div>
      ))}
    </div>
  );
}

function rotuloDe(cual: Respuesta, corte: number | null): string {
  if (cual === 'longitud') return 'longitud';
  if (cual === 'bytes') return 'las letras';
  if (cual === 'total') return 'en total';
  if (corte === null) return 'al cortar';
  return corte === 1 ? 'el primero' : `los ${corte} primeros`;
}

function valorDe(estado: Estado, lenguaje: Lenguaje, cual: Respuesta): string {
  const puntos = llegadas(estado);
  const { longitud, bytes, total } = guardar(lenguaje, puntos);
  if (cual === 'longitud') return `${longitud}`;
  if (cual !== 'corte') return `${numeroEscrito(cual === 'bytes' ? bytes : total)} bytes`;
  return loQueDa(lenguaje, puntos, estado.corte ?? 0) ?? 'se para';
}

function Respuestas({ estado, pieza }: ConPieza) {
  const { corte } = estado;
  return (
    <div className="unidades__respuestas">
      {RESPUESTAS.map((cual) => (
        <div key={cual} className="unidades__fila" data-cual={cual}>
          <span className="unidades__rotulo">{rotuloDe(cual, corte)}</span>
          {LENGUAJES.map((lenguaje) => (
            <span
              key={lenguaje}
              className="unidades__respuesta"
              data-mal={si(
                cual === 'corte' && corte !== null && loQueDa(lenguaje, llegadas(estado), corte) === null,
              )}
              {...pieza(idDeRespuesta(lenguaje, cual))}
            >
              <small className="unidades__quien">{NOMBRES[lenguaje]}</small>
              {cual === 'corte' && corte === null ? (
                <span className="unidades__hueco" aria-hidden="true" />
              ) : (
                <b data-valor>
                  <Escrito texto={valorDe(estado, lenguaje, cual)} />
                </b>
              )}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function Vista({ estado, anterior, paso, pieza }: Props) {
  const dibujo = useSeguir<HTMLDivElement>('[data-nueva]', paso);
  return (
    <div ref={dibujo} className="unidades banco__desliza">
      <div className="unidades__fila unidades__cabeza">
        <span className="unidades__rotulo" {...pieza('texto')}>
          letra
        </span>
        {LENGUAJES.map((lenguaje) => (
          <span key={lenguaje} className="unidades__lenguaje" {...pieza(lenguaje)}>
            <b>{NOMBRES[lenguaje]}</b>
            <small data-valor>{CODIFICACION[lenguaje](guardar(lenguaje, llegadas(estado)))}</small>
          </span>
        ))}
      </div>
      <Letras estado={estado} anterior={anterior} pieza={pieza} />
      <Respuestas estado={estado} pieza={pieza} />
    </div>
  );
}

/** La letra que llega va a las tres columnas a la vez. */
export function viajes({
  anterior,
  estado,
}: {
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  const lugar = estado.escritas - 1;
  const punto = estado.puntos[lugar];
  if (punto === undefined || lugar < anterior.escritas) return [];
  return LENGUAJES.map((lenguaje) => ({
    desde: idDeLetra(lugar),
    hacia: idGuardada(lenguaje, lugar),
    que: enHexadecimal(punto),
  }));
}

export default registrarVista(mesaDeLasUnidades, {
  Vista,
  viajes,
  acciones: otrosCortes,
  ajustables: ['una-entrada'],
  ajustes: [
    {
      clase: 'texto',
      id: 'texto',
      rotulo: 'El texto',
      ayuda: `Hasta ${MAXIMO_DE_LETRAS} letras. Puedes pegar una cara sonriente o una palabra en otro alfabeto.`,
      renglones: 1,
      leer: ({ texto }) => texto,
      poner: (_, texto) => leer(texto),
    },
  ],
});
