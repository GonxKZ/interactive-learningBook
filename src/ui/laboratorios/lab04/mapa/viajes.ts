/** Qué se mueve en cada paso: cada declaración hacia su sitio, y cada segmento, del disco a la memoria. */
import { LITERAL } from '#dominio/laboratorios/lab04/mapa/codigo.ts';
import { SEGMENTOS } from '#dominio/laboratorios/lab04/mapa/colocar.ts';
import type { EstadoDeMapa, SucesoDeMapa } from '#dominio/laboratorios/lab04/mapa/motor.ts';
import { NOMBRE_DE_SECCION } from '#dominio/laboratorios/lab04/mapa/narrar.ts';
import {
  examinarPieza,
  idDeCodigo,
  idDeObjeto,
  idDeSeccion,
  idDeSegmento,
} from '#dominio/laboratorios/lab04/mapa/piezas.ts';
import type { Viaje } from '../../../laboratorio/vista.ts';
import { buscanSitio, dondeEsta, objetosEn } from './geometria.ts';

interface Paso {
  readonly sucesos: readonly SucesoDeMapa[];
  readonly anterior: EstadoDeMapa;
  readonly estado: EstadoDeMapa;
}

/** Los sitios en los que un objeto está ahora y no estaba, con de dónde viene. */
function mudanzas(nombre: string, { anterior, estado }: Paso): readonly Viaje[] {
  const [antes, ahora] = [anterior, estado].map((uno) => {
    const objeto = uno.archivo.objetos.find((otro) => otro.nombre === nombre);
    return objeto === undefined ? [idDeObjeto(nombre)] : dondeEsta(uno, objeto);
  });
  const deDonde = antes?.find((id) => !(ahora ?? []).includes(id) && examinarPieza(anterior, id) !== null);
  return (ahora ?? [])
    .filter((hacia) => examinarPieza(anterior, hacia) === null)
    .map((hacia) => ({ desde: deDonde ?? idDeCodigo(nombre), hacia, que: nombre }));
}

function alPasar(suceso: SucesoDeMapa, dado: Paso): readonly Viaje[] {
  const { anterior, estado } = dado;
  if (suceso.tipo === 'no-procede') return [];
  const mudados = buscanSitio([suceso], estado).flatMap((nombre) => mudanzas(nombre, dado));
  const [primero] = mudados;
  const literal: readonly Viaje[] =
    primero !== undefined &&
    examinarPieza(anterior, 'literal/hola') === null &&
    examinarPieza(estado, 'literal/hola') !== null
      ? [{ desde: primero.desde, hacia: 'literal/hola', que: `"${LITERAL}"` }]
      : [];
  if (suceso.tipo === 'cambia') return [...mudados, ...literal];
  const { paso } = suceso;
  switch (paso.tipo) {
    case 'colocar':
      return [...mudados, ...literal];
    case 'llamar':
      return [
        ...mudados,
        ...estado.bloques
          .slice(anterior.bloques.length)
          .map(({ numero }): Viaje => ({ desde: 'monton', hacia: `bloque/${numero}`, que: 'malloc' })),
      ];
    case 'proyectar': {
      const hacia = idDeSegmento(paso.segmento);
      const secciones = SEGMENTOS.find(({ id }) => id === paso.segmento)?.secciones ?? [];
      const ocupadas = secciones.filter((seccion) =>
        seccion === 'text' ? estado.archivo.funciones.length > 0 : objetosEn(estado, seccion).length > 0,
      );
      return paso.segmento === 'cabeceras'
        ? [{ desde: 'ejecutable', hacia, que: 'cabeceras' }]
        : ocupadas.map((seccion) => ({
            desde: idDeSeccion(seccion),
            hacia,
            que: NOMBRE_DE_SECCION[seccion],
          }));
    }
    case 'hilo':
      return (['tdata', 'tbss'] as const)
        .flatMap((seccion) => objetosEn(estado, seccion))
        .map(({ nombre }) => ({
          nombre,
          hacia: `hilo/${paso.nombre}/${idDeObjeto(nombre).slice('objeto/'.length)}`,
        }))
        .filter(({ hacia }) => examinarPieza(estado, hacia) !== null)
        .map(({ nombre, hacia }) => ({ desde: idDeObjeto(nombre), hacia, que: nombre }));
    case 'volver':
      return [];
  }
}

export const viajesDe = (dado: Paso): readonly Viaje[] =>
  dado.sucesos.flatMap((suceso) => alPasar(suceso, dado));
