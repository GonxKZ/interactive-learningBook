/** Lo que cuenta la mesa `fuera-de-orden`: cómo se dice cada acción y cada cosa que ocurre en el núcleo. */
import type { Narracion } from '../../nucleo/motor.ts';
import { nombreDe } from '../comun/riscv/registros.ts';
import type { Registro } from '../comun/riscv/instrucciones.ts';
import { contar, contarParada, hexadecimal, listar } from '../comun/textos.ts';
import type { AccionDeNucleo, EstadoDeNucleo, Fuente, Nombrada, SucesoDeNucleo, Tapon } from './tipos.ts';

export const nombreDeRegistro = ({ banco, numero }: Registro): string => nombreDe(banco, numero);
/** `p37` es el registro físico entero 37; `pf12`, el 12 de coma flotante. */
export const nombreDeFisico = ({ registro: { banco }, fisico }: Fuente): string =>
  `${banco === 'x' ? 'p' : 'pf'}${String(fisico)}`;

/** «`a`», «`a` y `b`» o «`a`, `b` y 3 más». */
export function enumerar(nombradas: readonly Nombrada[]): string {
  const dichas = nombradas.map(({ texto }) => `\`${texto}\``);
  const [primera = 'ninguna', segunda, tercera, ...resto] = dichas;
  if (segunda === undefined) return primera;
  if (tercera === undefined) return `${primera} y ${segunda}`;
  return resto.length === 0
    ? `${primera}, ${segunda} y ${tercera}`
    : `${primera}, ${segunda} y ${String(resto.length + 1)} más`;
}

/** Lo que tapona la entrada, dicho como una frase que sigue a «no entra:». */
export function motivoDelAtasco({ causa, tope, banco }: Tapon, cabeza: Nombrada | null): string {
  const de = banco === 'x' ? 'enteros' : 'de coma flotante';
  switch (causa) {
    case 'bufer': {
      const culpable =
        cabeza === null ? '' : `, y la más vieja, \`${cabeza.texto}\`, no se ha podido retirar`;
      return `el búfer de reordenación tiene ocupados sus ${String(tope)} sitios${culpable}`;
    }
    case 'estaciones':
      return `las ${String(tope)} estaciones de reserva ${banco === 'x' ? 'de enteros y memoria' : de} están llenas de instrucciones que esperan sus datos`;
    case 'cargas':
      return `en la cola no caben más de ${contar(tope, 'carga', 'cargas')}`;
    case 'almacenamientos':
      return `en la cola no caben más de ${contar(tope, 'almacenamiento', 'almacenamientos')}`;
    case 'fisicos':
      return `de los ${String(tope)} registros físicos ${de} no queda ninguno libre`;
    case 'nombre-ocupado':
      return 'sin renombrado un registro no puede tener dos valores a la vez, y una más vieja todavía tiene que escribirlo o leerlo';
  }
}

export function describir(accion: AccionDeNucleo, { ciclo }: EstadoDeNucleo): string {
  switch (accion.tipo) {
    case 'ciclo':
      return `Pasa el ciclo ${String(ciclo + 1)}`;
    case 'hasta-que-pase-algo':
      return 'Sigue hasta el próximo ciclo en el que ocurra algo';
    case 'retirar-una':
      return 'Sigue hasta que se retire una instrucción';
    case 'ejecutar-todo':
      return 'Sigue hasta el final del programa';
  }
}

function contarPrevision(suceso: Extract<SucesoDeNucleo, { readonly tipo: 'prevision' }>): string {
  const { quien, toma, destino, esperaba, tiradas, recuperados, huellas } = suceso;
  if (esperaba)
    return `\`${quien.texto}\` ya sabe que va a ${hexadecimal(destino)}. La búsqueda estaba parada esperándolo.`;
  const adonde = toma ? `salta a ${hexadecimal(destino)}` : 'no salta';
  const tira =
    tiradas === 0
      ? 'Aún no había entrado nada detrás.'
      : `${contar(tiradas, 'instrucción que entró detrás se tira', 'instrucciones que entraron detrás se tiran')}.`;
  const vuelven = recuperados.map((destinado) => `\`${nombreDeRegistro(destinado.registro)}\``);
  const mapa =
    vuelven.length === 0
      ? ''
      : ` ${listar(vuelven)} ${vuelven.length === 1 ? 'vuelve a su registro' : 'vuelven a sus registros'} de antes.`;
  const cache =
    huellas === 0
      ? ''
      : ` En la caché se ${huellas === 1 ? 'queda la línea que habían traído' : `quedan las ${String(huellas)} líneas que habían traído`}.`;
  return `\`${quien.texto}\` ${adonde}, y se había apostado por lo contrario. ${tira}${mapa}${cache}`;
}

function contarCarga(suceso: Extract<SucesoDeNucleo, { readonly tipo: 'carga' }>): string {
  const { quien, direccion, traida, sitio, ciclos, del } = suceso;
  const cuantos = contar(ciclos, 'ciclo', 'ciclos');
  if (traida.desde === 'cola')
    return `\`${quien.texto}\` encuentra su dato en la cola: lo ha dejado ${del === null ? 'un almacenamiento anterior' : `\`${del.texto}\``}, que aún no ha escrito en la memoria.`;
  if (traida.enCamino)
    return `La línea de ${hexadecimal(direccion)} ya venía de camino. \`${quien.texto}\` no la pide otra vez y espera ${cuantos}.`;
  return `\`${quien.texto}\` no tiene el dato de ${hexadecimal(direccion)} cerca. Lo trae de ${sitio} y tarda ${cuantos}.`;
}

function texto(suceso: SucesoDeNucleo): string {
  switch (suceso.tipo) {
    case 'ciclo': {
      const { ciclo, esperados, entran, enVuelo } = suceso;
      const espera =
        esperados === 0
          ? ''
          : `${esperados === 1 ? 'Ha pasado un ciclo' : `Han pasado ${String(esperados)} ciclos`} sin que cambiara nada. `;
      const dentro =
        enVuelo === 0
          ? 'ya no queda ninguna dentro'
          : `hay ${contar(enVuelo, 'instrucción', 'instrucciones')} dentro`;
      return entran.length === 0
        ? `${espera}Ciclo ${String(ciclo)}. ${dentro.charAt(0).toUpperCase()}${dentro.slice(1)}.`
        : `${espera}Ciclo ${String(ciclo)}. ${entran.length === 1 ? 'Entra' : 'Entran'} ${enumerar(entran)} y ${dentro}.`;
    }
    case 'retirada': {
      const { quienes } = suceso;
      return quienes.length === 1
        ? `${enumerar(quienes)} se retira. Lo que ha hecho ya es definitivo.`
        : `Se retiran ${enumerar(quienes)}, en el orden del programa.`;
    }
    case 'escritura':
      return `\`${suceso.quien.texto}\` escribe por fin ${String(suceso.valor)} en la dirección ${hexadecimal(suceso.direccion)}. Hasta retirarse lo guardaba en la cola.`;
    case 'termina': {
      const { quien, destino, valor, falla, despierta, detras } = suceso;
      if (falla)
        return `\`${quien.texto}\` ha hecho algo que no se puede hacer. El núcleo lo apunta y no lo atiende hasta que le toque retirarse.`;
      const deja =
        destino === null || valor === null
          ? 'termina'
          : `termina y deja su resultado en ${nombreDeFisico(destino)}`;
      const avisa =
        despierta.length === 0
          ? ''
          : ` ${despierta.length === 1 ? 'Era lo único que le faltaba a' : 'Era lo único que les faltaba a'} ${enumerar(despierta)}.`;
      const cola = detras === null ? '' : ` No se puede retirar hasta que termine \`${detras.texto}\`.`;
      return `\`${quien.texto}\` ${deja}.${avisa}${cola}`;
    }
    case 'terminan':
      return `Terminan ${String(suceso.cuantas)} instrucciones${suceso.despiertan === 0 ? '' : ` y a ${String(suceso.despiertan)} de las que esperaban ya no les falta ningún dato`}.`;
    case 'prevision':
      return contarPrevision(suceso);
    case 'empieza': {
      const { quien, puerto, adelanta } = suceso;
      const donde = `\`${quien.texto}\` tiene todos sus datos y empieza en «${puerto}»`;
      if (adelanta.length === 0) return `${donde}.`;
      return `${donde}. Adelanta a ${enumerar(adelanta)}, que ${adelanta.length === 1 ? 'es más vieja y sigue' : 'son más viejas y siguen'} esperando.`;
    }
    case 'empiezan': {
      const { quienes, adelantan } = suceso;
      const adelantos =
        adelantan === 0
          ? ''
          : ` ${contar(adelantan, 'adelanta a alguna más vieja', 'adelantan a alguna más vieja')}.`;
      return `Empiezan ${enumerar(quienes)}, cada una en su puerto.${adelantos}`;
    }
    case 'carga':
      return contarCarga(suceso);
    case 'renombra': {
      const { quien, fuentes, destino } = suceso;
      const distintas = new Set(
        fuentes.map((fuente) => `\`${nombreDeRegistro(fuente.registro)}\` de ${nombreDeFisico(fuente)}`),
      );
      const lee = [...distintas].join(' y ');
      const partes = [
        ...(fuentes.length === 0 ? [] : [`leerá ${lee}`]),
        ...(destino === null
          ? []
          : [
              `escribirá en ${nombreDeFisico(destino)}, que desde ahora es \`${nombreDeRegistro(destino.registro)}\``,
            ]),
      ];
      return `\`${quien.texto}\` ${partes.length === 0 ? 'no usa ningún registro' : partes.join(' y ')}.`;
    }
    case 'renombran':
      return `Se renombran ${String(suceso.cuantas)} instrucciones, y todas encuentran sitio.`;
    case 'atasco':
      return `\`${suceso.quien.texto}\` no entra: ${motivoDelAtasco(suceso.tapon, suceso.cabeza)}.`;
    case 'parada': {
      const tira =
        suceso.tiradas === 0
          ? ''
          : ` ${contar(suceso.tiradas, 'instrucción posterior se tira', 'instrucciones posteriores se tiran')}, como si no hubieran entrado.`;
      return `${contarParada(suceso.parada)}. Ha tardado ${contar(suceso.ciclo, 'ciclo', 'ciclos')}.${tira}`;
    }
    case 'lote': {
      const final = suceso.parada === null ? '' : ` ${contarParada(suceso.parada)}.`;
      return `Pasan ${contar(suceso.ciclos, 'ciclo', 'ciclos')}, hasta el ${String(suceso.ciclo)}, y se ${suceso.retiradas === 1 ? 'retira' : 'retiran'} ${contar(suceso.retiradas, 'instrucción', 'instrucciones')}.${final}`;
    }
    case 'ya-termino':
      return `El programa ya se había detenido en el ciclo ${String(suceso.ciclo)}. Cambia algo o vuelve al principio.`;
    case 'con-errores':
      return `No se puede ejecutar. En la línea ${String(suceso.linea)}: ${suceso.mensaje}`;
  }
}

export const narrar = (suceso: SucesoDeNucleo): Narracion => ({
  texto: texto(suceso),
  piezas: suceso.piezas,
});
