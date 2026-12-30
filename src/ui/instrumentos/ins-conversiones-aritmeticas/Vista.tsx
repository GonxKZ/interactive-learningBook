/**
 * Dos números, cada uno en su regla, y un tablero con los tipos de C++ ordenados por su rango. La regla tiene el 0 en medio y
 * dice hasta dónde llega el tipo que lleva puesto cada uno. En el tablero, las fichas `a` y `b` suben hasta que las dos están
 * en el mismo tipo. Si al subir se pierde el signo, se ve en la regla: el número salta al otro extremo.
 *
 * Tocar un hueco del tablero declara esa variable con ese tipo, y la cuenta vuelve a empezar. En la columna de la derecha
 * están los que no llevan signo.
 */
import type { MouseEvent } from 'react';
import {
  coinciden,
  comoResultado,
  idDeFicha,
  idDeHueco,
  idDeTipo,
  NOMBRES,
} from '#dominio/instrumentos/ins-conversiones-aritmeticas/motor.ts';
import type { Estado, Nombre } from '#dominio/instrumentos/ins-conversiones-aritmeticas/motor.ts';
import { insConversionesAritmeticas } from '#dominio/instrumentos/ins-conversiones-aritmeticas/instrumento.ts';
import {
  comoNumero,
  enElPapel,
  esReal,
  llevaSigno,
  TIPOS,
} from '#dominio/instrumentos/ins-conversiones-aritmeticas/mezcla.ts';
import type { Tipo } from '#dominio/instrumentos/ins-conversiones-aritmeticas/mezcla.ts';
import type { Medidas } from '#ui/instrumentos/formas/comun.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { alcanceDe, enLaRegla, MARCAS } from './regla.ts';

type Props = PropsDeVista<typeof insConversionesAritmeticas>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** Lo que ha pasado de un paso al siguiente, para que se vea a medio camino. */
const entre = (antes: number, ahora: number): string | number =>
  antes === ahora ? ahora : `calc(${antes} + ${ahora - antes} * var(--t))`;

const Ficha = ({ nombre, ...suyos }: { readonly nombre: Nombre } & Partial<ReturnType<Props['pieza']>>) => (
  <i className="mezcla-ficha" data-nombre={nombre} {...suyos}>
    {nombre}
  </i>
);

/** Un número en su regla. La franja es lo que cabe en su tipo de ahora. */
function UnNumero({
  nombre,
  estado,
  anterior,
  pieza,
}: { readonly nombre: Nombre } & Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const { tipo, valor } = estado[nombre];
  const antes = (anterior ?? estado)[nombre];
  const [deAntes, deAhora] = [alcanceDe(antes.tipo, estado.plataforma), alcanceDe(tipo, estado.plataforma)];
  const medidas: Medidas = {
    '--desde': entre(deAntes.desde, deAhora.desde),
    '--hasta': entre(deAntes.hasta, deAhora.hasta),
    '--firme': deAhora.firme,
    '--punto': entre(enLaRegla(antes.valor), enLaRegla(valor)),
  };
  return (
    <div className="mezcla-numero" style={medidas} {...pieza(nombre)}>
      <span>
        <Ficha nombre={nombre} />
        <code>{tipo}</code>
        <b data-valor>{comoNumero(valor)}</b>
      </span>
      <span className="mezcla-regla" data-real={si(esReal(tipo))} aria-hidden="true">
        <i />
        <i />
      </span>
    </div>
  );
}

const Marcas = () => (
  <p className="mezcla-marcas" aria-hidden="true">
    {MARCAS.map(({ texto, en }) => {
      const medidas: Medidas = { '--en': en };
      return (
        <small key={texto} style={medidas}>
          {texto}
        </small>
      );
    })}
  </p>
);

/** El nombre corto: si no lleva signo, ya lo dice su columna. */
const enSuColumna = (tipo: Tipo): string =>
  llevaSigno(tipo) ? tipo : tipo === 'unsigned' ? 'int' : tipo.replace('unsigned ', '');

function UnTipo({
  tipo,
  estado,
  pieza,
  actuar,
}: { readonly tipo: Tipo } & Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  return (
    <div
      className="mezcla-tipo"
      data-comun={si(estado.mezcla?.comun === tipo)}
      data-ancho={si(esReal(tipo))}
      data-sin-signo={si(!llevaSigno(tipo))}
      {...pieza(idDeTipo(tipo))}
    >
      <span>
        {!llevaSigno(tipo) && <i>unsigned </i>}
        {enSuColumna(tipo)}
      </span>
      {NOMBRES.map((nombre) => {
        const { declarado, tipo: ahora } = estado[nombre];
        if (ahora === tipo) return <Ficha key={nombre} nombre={nombre} {...pieza(idDeFicha(nombre))} />;
        return (
          <span
            key={nombre}
            className="mezcla-hueco"
            {...pieza(idDeHueco(tipo, nombre))}
            onClick={
              actuar === null
                ? undefined
                : (evento: MouseEvent) => {
                    // Declara la variable, y con eso basta: que no se abra además la nota del hueco.
                    evento.preventDefault();
                    actuar({ tipo: 'declarar', nombre, como: tipo });
                  }
            }
          >
            {/* El hueco tiene la forma de su ficha. En el de donde ha salido queda además su letra. */}
            <small data-nombre={nombre} data-de-aqui={si(declarado === tipo)}>
              {declarado === tipo && nombre}
            </small>
          </span>
        );
      })}
    </div>
  );
}

/** De más rango a menos, que es hacia donde se sube. */
const DE_ARRIBA_ABAJO = TIPOS.toReversed();

function Resultado({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { resultado, operacion, a, b } = estado;
  const papel = enElPapel(operacion, a.escrito, b.escrito);
  const enPalabras = typeof papel === 'boolean' ? (papel ? 'verdadero' : 'falso') : comoNumero(papel);
  return (
    <div
      className="mezcla-resultado"
      data-no-coincide={si(resultado !== null && !coinciden(resultado, papel))}
    >
      <p {...pieza('resultado')}>
        <code>a {operacion} b</code>
        <b data-valor>{comoResultado(resultado)}</b>
      </p>
      <p>
        <span>En un papel</span>
        <b>{enPalabras}</b>
      </p>
    </div>
  );
}

const elegido = ({ mezcla }: Estado): string => mezcla?.comun ?? 'sin elegir';

function Vista({ estado, anterior, paso, pieza, actuar }: Props) {
  const medidas: Medidas = {
    '--t': `clamp(0, calc(var(--paso, ${paso}) - ${Math.max(0, paso - 1)}), 1)`,
  };
  const comunes = { estado, anterior, pieza, actuar };
  return (
    <Dibujo paso={paso} mira={estado.resultado === null ? '.mezcla-tipo[data-comun]' : '.mezcla-resultado'}>
      <div className="mezcla" style={medidas}>
        <div className="mezcla-numeros">
          {NOMBRES.map((nombre) => (
            <UnNumero key={nombre} nombre={nombre} {...comunes} />
          ))}
          <Marcas />
        </div>
        <div className="mezcla-tablero">
          <p {...pieza('comun')}>
            Tipo común: <b data-valor>{elegido(estado)}</b>
          </p>
          <div {...pieza('tipos')}>
            {DE_ARRIBA_ABAJO.map((tipo) => (
              <UnTipo key={tipo} tipo={tipo} {...comunes} />
            ))}
            <small aria-hidden="true">↑ sin signo</small>
          </div>
        </div>
        <Resultado estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

export default registrarVista(insConversionesAritmeticas, {
  Vista,
  ajustes,
  ajustables: ['tus-numeros'],
});
