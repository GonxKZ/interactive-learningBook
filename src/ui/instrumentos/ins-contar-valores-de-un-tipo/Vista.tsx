/**
 * Arriba, el tipo, con una raya debajo del trozo que se acaba de contar. En medio, sus valores uno a uno. Un producto es
 * una rejilla, y su cuenta es la de las casillas. Una suma es una fila por alternativa. Debajo, las cuentas hechas.
 *
 * Si los valores no caben en casillas que se puedan tocar, cada uno es un punto. Si ni así caben, se dice cuántos son.
 */
import { CABEN, figuraDe, seTocan } from '#dominio/instrumentos/ins-contar-valores-de-un-tipo/figura.ts';
import type { Figura } from '#dominio/instrumentos/ins-contar-valores-de-un-tipo/figura.ts';
import { mesaDeContar } from '#dominio/instrumentos/ins-contar-valores-de-un-tipo/instrumento.ts';
import { leer } from '#dominio/instrumentos/ins-contar-valores-de-un-tipo/leer.ts';
import {
  contadoAhora,
  idDeValor,
  porHacer,
} from '#dominio/instrumentos/ins-contar-valores-de-un-tipo/piezas.ts';
import { idDeCuenta } from '#dominio/instrumentos/ins-contar-valores-de-un-tipo/textos.ts';
import {
  cuantos,
  cuenta,
  enCifras,
  escribir,
} from '#dominio/instrumentos/ins-contar-valores-de-un-tipo/tipos.ts';
import type { Tipo } from '#dominio/instrumentos/ins-contar-valores-de-un-tipo/tipos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas, Reparte } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDeContar>;

// — El tipo ——————————————————————————————————————————————————————————————————————————————————————

/** El tipo entero, con la raya debajo de la primera vez que aparece el que se ha contado. */
function Escrito({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const entero = escribir(estado.tipo);
  const contado = contadoAhora(estado);
  const suyo = contado === null ? '' : escribir(contado);
  const en = suyo === '' ? 0 : entero.indexOf(suyo);
  return (
    <code className="contar__tipo" {...pieza('tipo')}>
      {entero.slice(0, en)}
      <span data-contado={suyo === '' ? undefined : ''}>{entero.slice(en, en + suyo.length)}</span>
      {entero.slice(en + suyo.length)}
    </code>
  );
}

// — Los valores ——————————————————————————————————————————————————————————————————————————————————

function Rejilla({
  figura: { columnas, filas },
  pieza,
}: {
  readonly figura: Figura;
  readonly pieza: Reparte | null;
}) {
  const medidas: Medidas = { '--columnas': Math.max(...filas.map((fila) => fila.valores.length)) };
  /** Cuántos valores hay en las filas de encima. */
  const antesDe = (cual: number): number =>
    filas.slice(0, cual).reduce((suma, fila) => suma + fila.valores.length, 0);
  return (
    <div className="contar__rejilla" style={medidas} data-suma={columnas === null ? '' : undefined}>
      {columnas !== null && (
        <>
          <span />
          {columnas.map((columna) => (
            <small key={columna} className="contar__columna">
              {columna}
            </small>
          ))}
        </>
      )}
      {filas.map((fila, i) => (
        <div key={i} className="contar__fila">
          <small>{fila.rotulo}</small>
          {fila.valores.map((valor, k) => (
            <i
              key={valor}
              className="contar__valor"
              {...(pieza === null ? {} : pieza(idDeValor(antesDe(i) + k)))}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function Puntos({ tipo }: { readonly tipo: Tipo }) {
  const figura = figuraDe(tipo);
  if (figura === null) return <p className="contar__muchos">Son demasiados para enseñarlos uno a uno.</p>;
  return (
    <div className="contar__puntos">
      {figura.filas.map((fila, i) => (
        <span key={i}>
          {fila.valores.map((valor) => (
            <i key={valor} />
          ))}
        </span>
      ))}
    </div>
  );
}

/** Con `pieza`, los valores se tocan. Sin ella, solo guardan el sitio. */
function LosDe({ tipo, pieza }: { readonly tipo: Tipo; readonly pieza: Reparte | null }) {
  const figura = figuraDe(tipo);
  return figura !== null && seTocan(figura) ? (
    <Rejilla figura={figura} pieza={pieza} />
  ) : (
    <Puntos tipo={tipo} />
  );
}

/** Ocupa siempre lo que ocupe la figura más grande, para que no se mueva lo de debajo. */
function Valores({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const ahora = contadoAhora(estado);
  return (
    <div className="contar__figura" {...pieza('figura')}>
      {porHacer(estado).map((tipo, i) => (
        <div key={i} data-callado aria-hidden>
          <LosDe tipo={tipo} pieza={null} />
        </div>
      ))}
      <div>
        {ahora === null ? (
          <p className="contar__muchos">Aún no se ha contado nada.</p>
        ) : (
          <LosDe tipo={ahora} pieza={pieza} />
        )}
      </div>
    </div>
  );
}

// — Las cuentas ——————————————————————————————————————————————————————————————————————————————————

const Cuentas = ({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <div className="contar__cuentas" {...pieza('cuentas')}>
    {porHacer(estado).map((tipo, i) => {
      const hecho = i < estado.contados;
      const total = enCifras(cuantos(tipo));
      const toda = cuenta(tipo) === total ? total : `${cuenta(tipo)} = ${total}`;
      return (
        <span
          key={i}
          className="contar__cuenta"
          data-hecha={hecho ? '' : undefined}
          data-ahora={i === estado.contados - 1 ? '' : undefined}
          {...pieza(idDeCuenta(i))}
        >
          <code>{escribir(tipo)}</code>
          <span className="contar__total">
            <b data-callado aria-hidden>
              {toda}
            </b>
            <b data-valor>{hecho ? toda : 'por contar'}</b>
          </span>
        </span>
      );
    })}
  </div>
);

const Vista = ({ estado, pieza, paso }: Props) => (
  <Dibujo paso={paso} mira="[data-ahora]">
    <Escrito estado={estado} pieza={pieza} />
    <Valores estado={estado} pieza={pieza} />
    <Cuentas estado={estado} pieza={pieza} />
  </Dibujo>
);

/** Con más, las cuentas no caben en la página. */
const TIPOS = 6;

export default registrarVista(mesaDeContar, {
  Vista,
  ajustables: ['escribe-un-tipo'],
  ajustes: [
    {
      clase: 'texto',
      id: 'texto',
      rotulo: 'El tipo',
      ayuda: `Las casillas se tocan si no hay más de ${CABEN.filas} filas de ${CABEN.columnas}.`,
      renglones: 1,
      leer: ({ texto }) => texto,
      poner: (configuracion, escrito) => {
        const leido = leer(escrito);
        if ('error' in leido) return leido;
        const texto = escribir(leido.tipo);
        return porHacer({ tipo: leido.tipo }).length > TIPOS || texto.length > 90
          ? { error: 'Es demasiado largo para esta página. Prueba con uno más corto.' }
          : { ...configuracion, texto };
      },
    },
  ],
});
