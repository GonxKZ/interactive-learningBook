/** Lo que se pinta mal o no se pinta: vacíos, imágenes rotas, valores imposibles y referencias rotas. */
import type { Defecto } from '../defectos.ts';
import { fragmento } from '../formato.ts';
import type { Instantanea } from '../instantanea.ts';
import { implicado, nombre } from './comun.ts';

export function integridad(instantanea: Instantanea): readonly Defecto[] {
  const de = (elemento: number) => ({
    nombre: nombre(instantanea, elemento),
    implicados: [implicado(instantanea, elemento)],
  });
  return [
    ...instantanea.vacios.map((elemento): Defecto => ({
      clase: 'vacio',
      mensaje: `${de(elemento).nombre} está vacío: no tiene nada visible dentro`,
      implicados: de(elemento).implicados,
    })),
    ...instantanea.imagenesRotas.map((elemento): Defecto => ({
      clase: 'imagen-rota',
      mensaje: `${de(elemento).nombre} no se ha podido cargar`,
      implicados: de(elemento).implicados,
    })),
    ...instantanea.atributosInvalidos.map(({ elemento, atributo, valor }): Defecto => ({
      clase: 'svg-invalido',
      // «#texto» es el texto visible del elemento, no un atributo: un objeto que se pintó sin convertir.
      mensaje:
        atributo === '#texto'
          ? `${de(elemento).nombre} muestra «${fragmento(valor, 60)}»`
          : `${de(elemento).nombre} tiene ${atributo}="${fragmento(valor, 60)}"`,
      implicados: de(elemento).implicados,
    })),
    ...instantanea.referenciasRotas.map(({ elemento, atributo, destino }): Defecto => ({
      clase: 'referencia-rota',
      mensaje: `${de(elemento).nombre}: ${atributo} apunta a #${destino}, que no existe en la página`,
      implicados: de(elemento).implicados,
    })),
  ];
}
