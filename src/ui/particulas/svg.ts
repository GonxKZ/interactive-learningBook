/**
 * La estampa: la caja y su memoria en SVG. Es lo que se ve antes de que llegue el JavaScript, si no llega, y en
 * papel. Usa las mismas formas que el lienzo, y solo lleva geometría y clases; las tintas las pone la hoja de
 * estilos.
 */
import { leerParticula } from '#dominio/particulas/bufer.ts';
import {
  BYTES_POR_LINEA,
  bytesDeLaMemoria,
  seLee,
  trozosDe,
  type Campo,
} from '#dominio/particulas/memoria.ts';
import { VERSIONES } from '#dominio/particulas/versiones.ts';
import {
  aPantalla,
  bytesEnPantalla,
  celdaEnPantalla,
  lineaEnPantalla,
  planoDeLaCaja,
  planoDeLaMemoria,
  radioDelPunto,
  RAYADO,
  tramaPara,
  type PlanoDeLaMemoria,
  type Punto,
  type Rectangulo,
} from './geometria.ts';
import { contornoDe, grabar } from './grabado.ts';
import type { Capas } from './lienzo.ts';
import type { Seguida, Sesion } from './sesion.ts';

export const LADO_DE_LA_CAJA = 480;
export const ANCHO_DE_LA_MEMORIA = 480;
/** Con más partículas, el campo de una mide menos de un píxel y el HTML pesaría más que el capítulo. */
const MAXIMO_CON_CAMPOS = 300;

const redondo = (n: number): string => String(Math.round(n * 10) / 10);

/** Un desplazamiento, en décimas, con los menos caracteres posibles: `1.5-.3` en vez de `1.5 -0.3`. */
function desplazamiento(dx: number, dy: number): string {
  const [x = '', y = ''] = [dx, dy].map((decimas) => String(decimas / 10).replace(/^(-?)0\./u, '$1.'));
  return y.startsWith('-') ? `${x}${y}` : `${x} ${y}`;
}

/**
 * Los puntos, cada uno contado desde el anterior. Entre dos seguidos hay poca distancia, y así el HTML ocupa
 * menos de la mitad.
 */
function desdeElAnterior(puntos: readonly Punto[]): readonly string[] {
  let [antesX, antesY] = [0, 0];
  return puntos.map(([x, y]) => {
    const [aquiX, aquiY] = [Math.round(x * 10), Math.round(y * 10)];
    const parte = desplazamiento(aquiX - antesX, aquiY - antesY);
    [antesX, antesY] = [aquiX, aquiY];
    return parte;
  });
}

const recorrido = (puntos: readonly Punto[]): string => {
  const [primero = '', ...demas] = desdeElAnterior(puntos);
  return `M${primero}l${demas.join(' ').replaceAll(' -', '-')}`;
};
/** Un punto gordo en cada sitio, si el trazo acaba en redondo. */
const discosEn = (puntos: readonly Punto[]): string =>
  desdeElAnterior(puntos)
    .map((parte) => `m${parte}h0`)
    .join('');
const recto = ({ x, y, ancho, alto }: Rectangulo): string =>
  `M${redondo(x)} ${redondo(y)}h${redondo(ancho)}v${redondo(alto)}h${redondo(-ancho)}z`;
const trazo = (clase: string, d: string, atributos = ''): string =>
  d === '' ? '' : `<path class="${clase}"${atributos} d="${d}"/>`;

/** Las líneas que ocupa la versión que más memoria gasta, para que todas se dibujen a la misma escala. */
export const lineasComoMucho = (cuantas: number): number =>
  Math.max(
    ...Object.values(VERSIONES).map(
      ({ disposicion }) => bytesDeLaMemoria(disposicion, cuantas) / BYTES_POR_LINEA,
    ),
  );

export function svgDeLaCaja(sesion: Sesion, seguida: Seguida | null, capas: Capas): string {
  const { bufer, estela } = sesion;
  const plano = planoDeLaCaja({ x: 0, y: 0, ancho: LADO_DE_LA_CAJA, alto: LADO_DE_LA_CAJA }, bufer.lado);
  const puntos = Array.from({ length: bufer.cuantas }, (_, i) => {
    const p = leerParticula(bufer, i);
    return aPantalla(plano, p.x, p.y);
  });
  const radio = radioDelPunto(plano.escala);
  const partes: string[] = [];
  if (seguida !== null && capas.vecinas) {
    const celdas = seguida.vecindario.celdas.map((c) => celdaEnPantalla(plano, c, bufer.celdasPorLado));
    partes.push(trazo('celdas', celdas.map(recto).join('')));
  }
  const trama = tramaPara(plano.escala);
  if (trama !== null) {
    // Con manchas grandes bastan menos puntos por raya, y el HTML adelgaza.
    const entrePuntos = Math.min(12, Math.max(8, plano.escala / 10));
    const { rayas } = grabar(plano, bufer, null, { ...trama, entrePuntos });
    partes.push(trazo('rayas', rayas.map((raya) => `${recorrido(contornoDe(raya))}z`).join('')));
  }
  if (capas.orden && puntos.length > 1) partes.push(trazo('orden', recorrido(puntos)));
  const discos = discosEn(puntos);
  if (radio > 1.5) partes.push(trazo('cercos', discos, ` stroke-width="${redondo(2 * radio + 3)}"`));
  partes.push(trazo('puntos', discos, ` stroke-width="${redondo(2 * radio)}"`));
  const pasos = estela.map(([x, y]) => aPantalla(plano, x, y));
  partes.push(trazo('estela', discosEn(pasos), ` stroke-width="${redondo(Math.max(2, radio))}"`));
  if (seguida !== null) {
    const [x, y] = aPantalla(plano, seguida.particula.x, seguida.particula.y);
    const empujan = capas.vecinas ? seguida.vecindario.vecinas.filter(({ empuje }) => empuje !== null) : [];
    const lineas = empujan.map((otra) => recorrido([[x, y], aPantalla(plano, otra.x, otra.y)])).join('');
    partes.push(trazo('empujes papel', lineas), trazo('empujes', lineas));
    const centro = `cx="${redondo(x)}" cy="${redondo(y)}"`;
    // Un `<svg>` dentro de otro recorta: el alcance no sale de la caja, y las partículas de la pared sí.
    if (capas.vecinas) {
      partes.push(`<svg><circle class="alcance" ${centro} r="${redondo(plano.escala)}"/></svg>`);
    }
    partes.push(`<circle class="seguida" ${centro} r="${redondo(Math.max(4.5, radio * 1.4))}"/>`);
  }
  partes.push(`<path class="pared" d="M0 0h${LADO_DE_LA_CAJA}v${LADO_DE_LA_CAJA}h-${LADO_DE_LA_CAJA}z"/>`);
  return `<svg viewBox="0 0 ${LADO_DE_LA_CAJA} ${LADO_DE_LA_CAJA}" aria-hidden="true">${partes.join('')}</svg>`;
}

/**
 * Las primeras `cuantas` líneas de la memoria. Cada columna es un solo trazo vertical tan ancho como ella, y
 * cortado: `desde` y `alto` dicen qué trozo de cada línea se pinta.
 */
function franjas(
  plano: PlanoDeLaMemoria,
  clase: string,
  cuantas: number,
  desde: number,
  alto: number,
): readonly string[] {
  const { lineasPorColumna, pasoAlto, anchoDeLinea } = plano;
  const enColumna = Array.from({ length: Math.ceil(cuantas / lineasPorColumna) }, (_, columna) => {
    const primera = columna * lineasPorColumna;
    const { x, y } = lineaEnPantalla(plano, primera);
    const cortes = Math.min(lineasPorColumna, cuantas - primera);
    return `M${redondo(x + anchoDeLinea / 2)} ${redondo(y + desde)}v${redondo((cortes - 1) * pasoAlto + alto)}`;
  });
  const cortado = `stroke-dasharray="${alto.toFixed(3)} ${(pasoAlto - alto).toFixed(3)}"`;
  return enColumna.map((d) => trazo(clase, d, ` stroke-width="${redondo(anchoDeLinea)}" ${cortado}`));
}

export function svgDeLaMemoria(sesion: Sesion, seguida: Seguida | null, capas: Capas): string {
  const { cuantas } = sesion;
  const { disposicion } = VERSIONES[sesion.version];
  const plano = planoDeLaMemoria(
    { x: 0, y: 0, ancho: ANCHO_DE_LA_MEMORIA, alto: LADO_DE_LA_CAJA },
    lineasComoMucho(cuantas),
  );
  const bytes = (direccion: number, n: number): string =>
    bytesEnPantalla(plano, direccion, n).map(recto).join('');

  const deLaVersion = bytesDeLaMemoria(disposicion, cuantas) / BYTES_POR_LINEA;
  const partes = [
    ...franjas(plano, 'renglones', plano.columnas * plano.lineasPorColumna, plano.altoDeLinea, 0.5),
    ...franjas(plano, 'lineas', deLaVersion, 0, plano.altoDeLinea),
  ];
  if (cuantas <= MAXIMO_CON_CAMPOS) {
    const porCampo = new Map<Campo, string>();
    for (let i = 0; i < cuantas; i += 1) {
      for (const { campo, direccion, bytes: n } of trozosDe(disposicion, cuantas, i, i)) {
        const rayas = bytesEnPantalla(plano, direccion, n).map(
          ({ x, y, ancho, alto }) => `M${redondo(x)} ${redondo(y + alto / 2)}h${redondo(ancho - 1)}`,
        );
        porCampo.set(campo, (porCampo.get(campo) ?? '') + rayas.join(''));
      }
    }
    for (const [campo, d] of porCampo) {
      const [raya, hueco] = RAYADO[campo];
      const trama = hueco === 0 ? '' : ` stroke-dasharray="${raya} ${hueco}"`;
      partes.push(trazo('campo', d, ` stroke-width="${redondo(plano.altoDeLinea)}"${trama}`));
    }
  }
  if (seguida !== null) {
    if (capas.vecinas) {
      const { lectura, vecindario } = seguida;
      partes.push(trazo('leidas', lectura.lineas.map((l) => recto(lineaEnPantalla(plano, l))).join('')));
      const leidos = vecindario.vecinas.flatMap(({ sitio, id }) =>
        trozosDe(disposicion, cuantas, sitio, id).filter(({ campo }) => seLee(campo)),
      );
      partes.push(trazo('leidos', leidos.map((t) => bytes(t.direccion, t.bytes)).join('')));
    }
    const suyos = seguida.trozos.filter(({ campo }) => campo !== 'dibujo');
    partes.push(trazo('suyos', suyos.map((t) => bytes(t.direccion, t.bytes)).join('')));
  }
  return `<svg viewBox="0 0 ${ANCHO_DE_LA_MEMORIA} ${LADO_DE_LA_CAJA}" aria-hidden="true">${partes.join('')}</svg>`;
}
