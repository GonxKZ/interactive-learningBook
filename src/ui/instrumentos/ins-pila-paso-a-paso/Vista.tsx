import { Fragment } from 'react';
import type { CSSProperties } from 'react';
import { deHex } from '#dominio/instrumentos/ins-paso-a-paso/numeros.ts';
import { idDeLinea } from '#dominio/instrumentos/ins-paso-a-paso/programa.ts';
import {
  A_LA_VISTA,
  aLaVista,
  mesaDeLaPila,
} from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { enFila, gruposDe, lasDeCerca, registrosDe, siguePor } from './geometria.ts';
import type { Palabra, Registro } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeLaPila>;

/** Las instrucciones de la función en marcha, con la flecha de `rip` en la que toca. */
function Programa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { nombre, lineas } = aLaVista(estado);
  const toca = deHex(estado.maquina.pc);
  const parado = estado.maquina.final !== null;
  const donde = lineas.findIndex(({ direccion }) => BigInt(direccion) === toca);
  const cual = parado ? -1 : donde;
  const cerca = lasDeCerca(donde, lineas.length, cual === -1);
  const contador = <span className="pila-contador" {...pieza('contador')} />;
  return (
    <div className="pila-programa" data-parado={cual === -1 ? '' : undefined} {...pieza('programa')}>
      <div className="pila-funcion">
        {nombre}
        {cual === -1 && (
          <span className="pila-perdido">
            {contador}
            {parado ? 'parado' : 'fuera'}
          </span>
        )}
      </div>
      {Array.from({ length: A_LA_VISTA }, (_, lugar) => {
        const linea = lineas[lugar];
        return (
          <div
            className="pila-renglon"
            key={linea?.numero ?? `hueco-${lugar}`}
            data-cerca={cerca.includes(lugar) ? '' : undefined}
          >
            <span className="pila-canto">{lugar === cual && contador}</span>
            {linea !== undefined && <code {...pieza(idDeLinea(linea))}>{linea.texto}</code>}
          </div>
        );
      })}
    </div>
  );
}

/** Un registro que señala un sitio, escrito a su lado. */
function Flecha({ registro, pieza }: { readonly registro: Registro | undefined } & Pick<Props, 'pieza'>) {
  if (registro === undefined) return null;
  return (
    <span className="pila-flecha" {...pieza(registro.id)}>
      {registro.id}
    </span>
  );
}

function Renglon({
  palabra: { id, direccion, bytes, rotulo, clase, pisada },
  tapa,
  flechas,
  pieza,
}: {
  readonly palabra: Palabra;
  /** El nombre de la función, en el primer renglón de su marco. */
  readonly tapa: string | null;
  readonly flechas: readonly Registro[];
} & Pick<Props, 'pieza'>) {
  const cima = flechas.find((registro) => registro.id === 'rsp');
  return (
    <div className="pila-palabra" data-clase={clase} data-pisada={pisada ? '' : undefined} {...pieza(id)}>
      <span className="pila-direccion">
        {cima === undefined ? direccion.toString(16).slice(-3) : <Flecha registro={cima} pieza={pieza} />}
      </span>
      <span className="pila-bytes">
        {bytes.map((byte) => (
          <span key={byte.id} className="pila-byte" {...pieza(byte.id)}>
            {byte.escrito}
          </span>
        ))}
      </span>
      <span className="pila-letrero">
        <span className="pila-rotulo">{rotulo}</span>
        {tapa !== null && (
          <span className="pila-tapa">
            {tapa.split(/(?<=_)(?=.)/u).map((trozo) => (
              <Fragment key={trozo}>
                {trozo}
                <wbr />
              </Fragment>
            ))}
          </span>
        )}
        <Flecha registro={flechas.find((registro) => registro.id === 'rbp')} pieza={pieza} />
      </span>
    </div>
  );
}

type Renglones = '--de-dos-en-dos' | '--de-uno-en-uno' | '--en-fila' | '--filas';
/** Los renglones que ocupan los registros sueltos: de dos en dos, de uno en uno o en la hoja más estrecha. */
const renglonesPara = (sueltos: number): CSSProperties & Readonly<Record<Renglones, number>> => ({
  '--de-dos-en-dos': Math.ceil(sueltos / 2),
  '--de-uno-en-uno': sueltos,
  '--en-fila': enFila(sueltos),
  '--filas': Math.ceil(sueltos / enFila(sueltos)),
});

function Vista({ estado, pieza }: Props) {
  const registros = registrosDe(estado);
  const grupos = gruposDe(estado);
  const { arriba, abajo } = siguePor(estado, grupos);
  // Sin `rsp`, que está siempre en la pila. A `rbp` se le guarda el sitio aunque se vaya con él.
  const sueltos = registros.length - 1;
  return (
    <div className="pila" style={renglonesPara(sueltos)}>
      <Programa estado={estado} pieza={pieza} />
      <div className="pila-registros" {...pieza('registros')}>
        {registros
          .filter(({ senala }) => senala === null)
          .map(({ id, valor, corto }) => (
            <span key={id} className="pila-registro" {...pieza(id)}>
              {id}{' '}
              <b data-valor>
                <span className="pila-largo">{valor}</span>
                <span className="pila-corto">{corto}</span>
              </b>
            </span>
          ))}
      </div>
      <div
        className="pila-tira"
        data-sigue-arriba={arriba ? '' : undefined}
        data-sigue-abajo={abajo ? '' : undefined}
        {...pieza('pila')}
      >
        {grupos.map(({ id, funcion, palabras }) => (
          <div key={id} className="pila-marco" data-libre={funcion === null ? '' : undefined} {...pieza(id)}>
            {palabras.map((palabra, cual) => (
              <Renglon
                key={palabra.id}
                palabra={palabra}
                tapa={cual === 0 ? (funcion ?? 'libre') : null}
                flechas={registros.filter(({ senala }) => senala === palabra.id)}
                pieza={pieza}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** De dónde salió lo que guarda una palabra, si se sabe: de `rip` o de un registro. */
function origenDe({ clase, rotulo }: Palabra): string | null {
  if (clase === 'vuelta') return 'contador';
  return clase === 'registro' ? rotulo : null;
}

const enHexadecimal = ({ bytes }: Palabra): string =>
  `0x${bytes
    .map(({ escrito }) => escrito)
    .join('')
    .replace(/^0+(?=.)/u, '')}`;

/** Lo que entra en la pila sale de un registro o de `rip`, y lo que se recoge vuelve a él. */
function viajes({
  anterior,
  estado,
}: {
  readonly anterior: Props['estado'];
  readonly estado: Props['estado'];
}): readonly Viaje[] {
  const enUso = (de: Props['estado']): readonly Palabra[] =>
    gruposDe(de)
      .filter(({ funcion }) => funcion !== null)
      .flatMap(({ palabras }) => palabras);
  const seVe = (de: Props['estado'], id: string): boolean => mesaDeLaPila.motor.examinar(de, id) !== null;
  /** Las palabras de una pila que no están en la otra y que vienen de un sitio que se ve. */
  const soloEn = (una: Props['estado'], otra: Props['estado']) => {
    const lasDeLaOtra = new Set(enUso(otra).map(({ id }) => id));
    return enUso(una).flatMap((palabra) => {
      const origen = origenDe(palabra);
      return lasDeLaOtra.has(palabra.id) || origen === null || !seVe(otra, origen)
        ? []
        : [{ palabra: palabra.id, origen, que: enHexadecimal(palabra) }];
    });
  };
  return [
    ...soloEn(estado, anterior).map(({ palabra, origen, que }) => ({ desde: origen, hacia: palabra, que })),
    ...soloEn(anterior, estado).map(({ palabra, origen, que }) => ({ desde: palabra, hacia: origen, que })),
  ];
}

export default registrarVista(mesaDeLaPila, {
  Vista,
  viajes,
  ajustables: ['un-nombre-largo'],
  ajustes: [
    {
      clase: 'texto',
      id: 'nombre',
      rotulo: 'El nombre que recibe',
      ayuda: 'Un byte que no sea una letra se escribe con su número en hexadecimal, como \\x41.',
      renglones: 1,
      leer: ({ entrada }) => entrada,
      poner: (configuracion, entrada) => ({ ...configuracion, entrada }),
    },
  ],
});
