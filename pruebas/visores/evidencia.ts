/**
 * La evidencia de prueba de los visores, servida por el mismo puerto que usa el libro.
 *
 * Lee `pruebas/visores/`: resultados generados de verdad con `generar/`. Se comprueba igual que la
 * evidencia del libro: esquema estricto, huella que coincide con las fuentes de hoy y cada paso
 * cumpliendo lo que su manifiesto espera. Un dato de prueba viejo es un error, como lo sería en un capítulo.
 *
 * Solo la usan las muestras de la galería y las pruebas. Cuando la rama de evidencia ofrezca
 * `abrirEvidencia()`, los capítulos usarán esa, y esta seguirá sirviendo los casos extremos.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Evidencia } from '#aplicacion/libro/libro.ts';
import type { IdEjemplo, IdRayosX } from '#dominio/compartido/identificadores.ts';
import { cumple } from '#dominio/evidencia/evidencia.ts';
import type { Ejecucion, Medicion, RayosX } from '#dominio/evidencia/evidencia.ts';
import {
  esquemaDeEjecucion,
  esquemaDeManifiesto,
  esquemaDeMedicion,
  esquemaDeRayosX,
  esquemaDeResultado,
} from './esquemas.ts';
import { carpetaDeEjemplo, huellaDeEjemplo, RAIZ_DE_PRUEBAS } from './rutas.ts';

function leerJson(ruta: string): unknown {
  try {
    return JSON.parse(readFileSync(ruta, 'utf8'));
  } catch (error) {
    throw new Error(`No se puede leer ${ruta.slice(RAIZ_DE_PRUEBAS.length - 'pruebas/visores'.length)}`, {
      cause: error,
    });
  }
}

/** Lo que falle al leer se entrega como promesa rechazada, como haría una lectura de verdad. */
function prometer<T>(trabajo: () => T): Promise<T> {
  return new Promise((resolver) => {
    resolver(trabajo());
  });
}

function comprobarHuella(id: IdEjemplo, huella: string, que: string): void {
  if (huella !== huellaDeEjemplo(id)) {
    throw new Error(`${que} de ${id} es viejo: sus fuentes han cambiado. Vuelve a generarlo.`);
  }
}

export function evidenciaDePrueba(): Evidencia {
  return {
    ejemplo: (id) =>
      prometer(() => {
        const carpeta = carpetaDeEjemplo(id);
        const manifiesto = esquemaDeManifiesto.parse(leerJson(join(carpeta, 'manifiesto.json')));
        const resultado = esquemaDeResultado.parse(leerJson(join(carpeta, 'resultados.json')));
        if (manifiesto.id !== id || resultado.id !== id) {
          throw new Error(`El ejemplo ${id} dice llamarse ${manifiesto.id}`);
        }
        comprobarHuella(id, resultado.huella, 'El resultado');
        for (const paso of manifiesto.pasos) {
          const obtenido = resultado.pasos.find(({ id: idDePaso }) => idDePaso === paso.id);
          if (obtenido === undefined || !cumple(paso.espera, obtenido)) {
            throw new Error(`El paso ${paso.id} de ${id} no hizo lo que su manifiesto espera`);
          }
        }
        const fuentes = new Map(
          manifiesto.archivos.map((archivo) => [archivo, readFileSync(join(carpeta, archivo), 'utf8')]),
        );
        return { manifiesto, resultado, fuentes };
      }),
    ejecucion: (id): Promise<Ejecucion> =>
      prometer(() => {
        const ejecucion = esquemaDeEjecucion.parse(leerJson(join(carpetaDeEjemplo(id), 'ejecucion.json')));
        comprobarHuella(id, ejecucion.huella, 'La ejecución');
        return ejecucion;
      }),
    rayosX: (id: IdRayosX): Promise<RayosX> =>
      prometer(() => {
        const rayos = esquemaDeRayosX.parse(leerJson(join(RAIZ_DE_PRUEBAS, 'rayosx', `${id}.json`)));
        if (rayos.id !== id) throw new Error(`Los rayos X ${id} dicen llamarse ${rayos.id}`);
        return rayos;
      }),
    medicion: (id): Promise<Medicion> =>
      prometer(() => {
        const medicion = esquemaDeMedicion.parse(leerJson(join(carpetaDeEjemplo(id), 'medicion.json')));
        comprobarHuella(id, medicion.huella, 'La medición');
        return medicion;
      }),
  };
}
