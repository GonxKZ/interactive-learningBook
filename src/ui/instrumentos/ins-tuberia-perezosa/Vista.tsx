/**
 * La fuente arriba, una placa por operación y la última abajo. Cada elemento baja por su columna hasta donde llega, y
 * en las filas por las que ha pasado queda lo que valía. Al ordenar, los guardados se cruzan en su fila.
 */
import type { CSSProperties } from 'react';
import { mesaDeLaTuberia } from '#dominio/instrumentos/ins-tuberia-perezosa/instrumento.ts';
import { cuentaDe, idDeElemento, idDeFila } from '#dominio/instrumentos/ins-tuberia-perezosa/piezas.ts';
import { leer } from '#dominio/instrumentos/ins-tuberia-perezosa/programa.ts';
import { tuberiaDe } from '#dominio/instrumentos/ins-tuberia-perezosa/tuberia.ts';
import type { Elemento } from '#dominio/instrumentos/ins-tuberia-perezosa/tuberia.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';

type Props = PropsDeVista<typeof mesaDeLaTuberia>;

const con = (medidas: Readonly<Record<`--${string}`, number>>): CSSProperties => medidas;

/** Lo que se lee en una columna y en una fila: el elemento, si está ahí, o lo que valía al pasar. */
function EnSuColumna({
  elemento,
  fila,
  pieza,
}: Pick<Props, 'pieza'> & { readonly elemento: Elemento; readonly fila: number }) {
  const { id, en, como, valor, pasos, columnas } = elemento;
  if (en < fila) return null;
  const donde = con({ '--columna': columnas[fila] ?? id });
  return en === fila ? (
    <span className="tuberia__elemento" data-como={como} style={donde} {...pieza(idDeElemento(elemento))}>
      <b data-valor>{valor}</b>
    </span>
  ) : (
    <i className="tuberia__huella" style={donde} aria-hidden="true">
      {pasos[fila] ?? ''}
    </i>
  );
}

function Vista({ estado, paso, pieza }: Props) {
  const dibujo = useSeguir<HTMLDivElement>('[data-como="va"]', paso);
  const tuberia = tuberiaDe(estado.programa);
  if (tuberia === null) return null;
  const filas = [tuberia.fuente, ...tuberia.etapas, tuberia.final];
  const letras = Math.max(
    2,
    ...estado.elementos.flatMap(({ pasos }) => pasos.map((uno) => String(uno).length)),
  );
  return (
    <div
      ref={dibujo}
      className="tuberia banco__desliza"
      style={con({ '--filas': filas.length, '--letras': letras })}
    >
      {filas.map(({ texto }, fila) => (
        <div key={fila} className="tuberia__fila" {...pieza(idDeFila(fila))}>
          <span className="tuberia__placa">
            <code>{texto}</code>
            <small data-valor>{cuentaDe(estado, tuberia, fila)}</small>
          </span>
          <span className="tuberia__columnas">
            {estado.elementos.map((elemento) => (
              <EnSuColumna key={elemento.id} elemento={elemento} fila={fila} pieza={pieza} />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

export default registrarVista(mesaDeLaTuberia, {
  Vista,
  ajustables: ['dos-pares', 'ordenar-para-el-primero'],
  ajustes: [
    {
      clase: 'texto',
      id: 'programa',
      rotulo: 'La tubería',
      ayuda:
        'La fuente puede ser Stream.of, List.of, Stream.iterate o IntStream.range. Un IntStream pasa a ser un Stream con boxed o con mapToObj. En medio caben cinco operaciones.',
      renglones: 6,
      leer: ({ programa }) => programa,
      poner: (configuracion, programa) => {
        const leida = leer(programa);
        return 'error' in leida ? leida : { ...configuracion, programa };
      },
    },
  ],
});
