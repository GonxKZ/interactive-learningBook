/**
 * Un número arriba, sus bits abajo y, en medio, la cuenta que lleva de uno a otros, dibujada como se hace a mano: la
 * escalera de divisiones del cuaderno, la cifra que sale de cada cuatro bits o los pesos que se suman a saltos en una
 * recta. Lo que todavía no ha salido tiene su sitio, vacío.
 */
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import {
  seSabeElBit,
  seSabeElNumero,
  seSabeLaCifra,
} from '#dominio/instrumentos/ins-cambio-de-base/cuenta.ts';
import type { EstadoDeBase, Fila } from '#dominio/instrumentos/ins-cambio-de-base/estado.ts';
import { mesaDelCambioDeBase } from '#dominio/instrumentos/ins-cambio-de-base/instrumento.ts';
import {
  aPatron,
  bitDe,
  casos,
  cifraHexadecimal,
  enDecimal,
  enHexadecimal,
  leer,
  leerEntero,
} from '#dominio/instrumentos/ins-cambio-de-base/representacion.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Bits } from '#ui/libro/papel/Bits.tsx';
import { pesoDe } from '#ui/libro/papel/bits.ts';
import type { GrupoDeBits } from '#ui/libro/papel/bits.ts';
import { divisionesDe, enLaRecta, marcasDe, saltosDe, sumaDelGrupo } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelCambioDeBase>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;
/** Medidas del dibujo que usa la hoja de estilos. */
const conMedidas = (medidas: Medidas): Medidas => medidas;

const deMayorAMenor = (cuantos: number): readonly number[] =>
  Array.from({ length: cuantos }, (_, i) => cuantos - 1 - i);

/** Tocar una pieza para cambiarla, sin que se abra además su nota. */
const alTocarla = (hacer: (() => void) | null) =>
  hacer === null
    ? undefined
    : (evento: MouseEvent) => {
        evento.preventDefault();
        hacer();
      };

// — El número ———————————————————————————————————————————————————————————————

function Lecturas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { patron, anchura, conSigno } = estado;
  const lectura = (suya: boolean): ReactNode => (
    <span
      className="base__dato"
      data-usada={suya === conSigno ? '' : undefined}
      {...pieza(suya ? 'lecturas/con-signo' : 'lecturas/sin-signo')}
    >
      {suya ? 'con signo' : 'sin signo'}{' '}
      <b data-valor>{seSabeElNumero(estado) ? enDecimal(leer(patron, anchura, suya)) : '…'}</b>
    </span>
  );
  return (
    <div className="base__lecturas" {...pieza('lecturas')}>
      {lectura(false)}
      {lectura(true)}
    </div>
  );
}

function EnHexadecimal({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { patron, anchura } = estado;
  const cifras = Array.from(enHexadecimal(patron, anchura).slice(2)).map((cifra, i, todas) =>
    seSabeLaCifra(estado, todas.length - 1 - i) ? cifra : '·',
  );
  return (
    <span className="base__dato" {...pieza('hexadecimal')}>
      en C <b data-valor>0x{cifras.join('')}</b>
    </span>
  );
}

// — La cuenta ———————————————————————————————————————————————————————————————

/** Las divisiones, una detrás de otra: el cociente de cada una es lo que divide la siguiente. */
function Escalera({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const divisiones = divisionesDe(estado.patron);
  return (
    <div className="base__escalera" style={conMedidas({ '--divisiones': divisiones })} {...pieza('cuenta')}>
      <span className="base__primero">{enDecimal(estado.patron)}</span>
      {estado.filas.map(({ entra, queda, cifra }, i) => (
        <span
          key={i}
          className="base__division"
          data-ultima={i === estado.filas.length - 1 ? '' : undefined}
          style={conMedidas({ '--i': i })}
          {...pieza(`cuenta/paso-${i}`)}
        >
          <span className="base__entra">{enDecimal(entra)} =</span>
          <span className="base__entre">2</span>
          <span className="base__por">·</span>
          <span className="base__queda">{enDecimal(queda)}</span>
          <span className="base__mas">+</span>
          <span className="base__sobra">{cifra}</span>
        </span>
      ))}
      {divisiones >= 6 && (
        <span className="base__como-se-lee" data-ya={estado.filas.length === divisiones ? '' : undefined}>
          los restos se leen de abajo arriba
        </span>
      )}
    </div>
  );
}

/** Los pesos, sumados a saltos en una recta que es igual con signo y sin él. */
function Saltos({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { filas, anchura } = estado;
  const ultima = filas.at(-1);
  const [antes, ahora] = [ultima?.entra ?? 0, ultima?.queda ?? 0].map(
    (suma) => 100 * enLaRecta(suma, anchura),
  );
  return (
    <div className="base__pesos" {...pieza('cuenta')}>
      <div className="base__recta">
        {saltosDe(estado).map(({ lugar, desde, ancho, alto, hacia }) => (
          <svg
            key={lugar}
            className="base__salto"
            data-hacia={hacia}
            data-ultimo={lugar === ultima?.lugar ? '' : undefined}
            style={conMedidas({ '--desde': 100 * desde, '--ancho': 100 * ancho, '--alto': 100 * alto })}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 100Q50 -100 100 100" vectorEffect="non-scaling-stroke" />
          </svg>
        ))}
        <span className="base__va" style={conMedidas({ '--antes': antes ?? 0, '--ahora': ahora ?? 0 })}>
          <span>{enDecimal(ultima?.queda ?? 0)}</span>
        </span>
        {marcasDe(anchura).map((marca) => (
          <span
            key={marca}
            className="base__marca"
            style={conMedidas({ '--en': 100 * enLaRecta(marca, anchura) })}
          >
            {enDecimal(marca)}
          </span>
        ))}
      </div>
      <p className="base__sumandos">
        {filas.map(({ entra, queda, cifra }, i) => {
          const suma = queda - entra;
          return (
            <span
              key={i}
              className="base__sumando"
              data-nada={cifra === 0 ? '' : undefined}
              {...pieza(`cuenta/paso-${i}`)}
            >
              {i > 0 && suma >= 0 ? '+' : ''}
              {enDecimal(suma)}
            </span>
          );
        })}
      </p>
    </div>
  );
}

// — Los bits —————————————————————————————————————————————————————————————————

function DelGrupo({ fila, pieza }: { readonly fila: Fila } & Pick<Props, 'pieza'>) {
  return (
    <span className="base__del-grupo" {...pieza(`cuenta/paso-${fila.lugar}`)}>
      {sumaDelGrupo(fila)}
      {fila.cifra > 9 && <> = {fila.cifra}</>}
    </span>
  );
}

function Cifra({
  estado,
  actuar,
  pieza,
  lugar,
}: Pick<Props, 'estado' | 'actuar' | 'pieza'> & { readonly lugar: number }) {
  const { patron, anchura, conSigno, metodo, filas } = estado;
  const valor = Math.floor(patron / 16 ** lugar) % 16;
  const seSabe = seSabeLaCifra(estado, lugar);
  const conUnoMas = patron + (valor === 15 ? -15 : 1) * 16 ** lugar;
  const fila = metodo === 'grupos' ? filas[lugar] : undefined;
  return (
    <span className="base__cifras">
      {fila !== undefined && <DelGrupo fila={fila} pieza={pieza} />}
      <span
        className="base__cifra"
        {...pieza(`hexadecimal/cifra-${lugar}`)}
        onClick={alTocarla(
          actuar === null || !seSabe
            ? null
            : () => {
                actuar({ tipo: 'escribir', numero: leer(conUnoMas, anchura, conSigno) });
              },
        )}
      >
        <b data-valor>{seSabe ? cifraHexadecimal(valor) : '·'}</b>
      </span>
    </span>
  );
}

/** El bit que mira la cuenta en este paso. */
const esElMirado = ({ metodo, filas }: EstadoDeBase, lugar: number): boolean =>
  metodo === 'pesos' && filas.at(-1)?.lugar === lugar;

function gruposDe({
  estado,
  actuar,
  pieza,
}: Pick<Props, 'estado' | 'actuar' | 'pieza'>): readonly GrupoDeBits[] {
  const { patron, anchura, conSigno } = estado;
  return deMayorAMenor(anchura / 4).map((grupo) => ({
    id: null,
    nombre: null,
    pie: <Cifra estado={estado} actuar={actuar} pieza={pieza} lugar={grupo} />,
    bits: deMayorAMenor(4).map((puesto) => {
      const lugar = 4 * grupo + puesto;
      const seSabe = seSabeElBit(estado, lugar);
      return {
        id: `patron/bit-${lugar}`,
        valor: seSabe ? bitDe(patron, lugar) : null,
        peso: pesoDe(lugar, anchura, conSigno),
        alTocar:
          actuar === null || !seSabe
            ? null
            : () => {
                actuar({ tipo: 'cambiar-bit', lugar });
              },
      };
    }),
  }));
}

function Vista({ estado, sucesos, paso, pieza, actuar }: Props) {
  const { metodo, filas, anchura } = estado;
  const mirado = deMayorAMenor(anchura).findIndex((lugar) => esElMirado(estado, lugar));
  return (
    <div
      className="base banco__desliza"
      data-metodo={metodo}
      data-llega={sucesos[0]?.tipo}
      style={conMedidas({ '--llega-en': paso })}
    >
      <div className="base__numero">
        <Lecturas estado={estado} pieza={pieza} />
        <EnHexadecimal estado={estado} pieza={pieza} />
        {metodo === 'grupos' && (
          <span className="base__dato" {...pieza('cuenta')}>
            cifras <b data-valor>{filas.length}</b> de {anchura / 4}
          </span>
        )}
      </div>
      {metodo === 'restos' && <Escalera estado={estado} pieza={pieza} />}
      {metodo === 'pesos' && <Saltos estado={estado} pieza={pieza} />}
      <div className="base__bits" data-mirado={mirado === -1 ? undefined : mirado} {...pieza('patron')}>
        <Bits grupos={gruposDe({ estado, actuar, pieza })} pieza={pieza} />
      </div>
    </div>
  );
}

export default registrarVista(mesaDelCambioDeBase, {
  Vista,
  viajes,
  ajustables: ['por-restos', 'de-cuatro-en-cuatro', 'el-mismo-byte'],
  ajustes: [
    {
      clase: 'texto',
      id: 'numero',
      rotulo: 'El número',
      ayuda: 'Con cifras decimales o en hexadecimal, como 0x4d.',
      renglones: 1,
      leer: ({ patron, anchura, metodo }) =>
        metodo === 'grupos' ? enHexadecimal(patron, anchura) : enDecimal(patron),
      poner: (configuracion, escrito) => {
        const { anchura, metodo } = configuracion;
        const numero = leerEntero(escrito);
        const patron = numero === null ? null : aPatron(numero, anchura);
        const conNegativos =
          metodo === 'pesos' ? `, o uno negativo desde ${enDecimal(-casos(anchura - 1))}` : '';
        return patron === null || (metodo !== 'pesos' && patron !== numero)
          ? { error: `Escribe un número de 0 a ${enDecimal(casos(anchura) - 1)}${conNegativos}.` }
          : { ...configuracion, patron };
      },
    },
  ],
});
