/**
 * Resultados guardados para las pruebas: un ejemplo inventado, `prueba/eco`, que escribe dos líneas. No
 * sale en ninguna página del libro.
 */
import type { EjemploComprobado, Evidencia } from '../../src/application/libro/libro.ts';
import type { IdEjemplo } from '../../src/domain/compartido/identificadores.ts';

const ECO: EjemploComprobado = {
  manifiesto: {
    id: 'prueba/eco',
    titulo: 'Eco',
    archivos: ['eco.c'],
    pasos: [
      { id: 'compilar', titulo: 'Compilar', orden: 'cc eco.c', espera: { clase: 'exito' } },
      { id: 'ejecutar', titulo: 'Ejecutar', orden: './a.out', espera: { clase: 'exito' } },
    ],
    determinista: true,
  },
  resultado: {
    id: 'prueba/eco',
    huella: '0'.repeat(64),
    ejecutado: '2026-01-01T00:00:00Z',
    herramientas: {},
    pasos: [
      { id: 'compilar', orden: 'cc eco.c', codigoDeSalida: 0, senal: null, salida: '', errores: '' },
      {
        id: 'ejecutar',
        orden: './a.out',
        codigoDeSalida: 0,
        senal: null,
        salida: 'saldo 70\nintentos 98\n',
        errores: '',
      },
    ],
  },
  fuentes: new Map([['eco.c', '']]),
};

const falta = (id: IdEjemplo) => Promise.reject(new Error(`No hay resultados guardados de «${id}».`));

export const evidenciaDePrueba: Evidencia = {
  ejemplo: (id) => (id === ECO.manifiesto.id ? Promise.resolve(ECO) : falta(id)),
  ejecucion: falta,
  rayosX: (id) => Promise.reject(new Error(`No hay rayos X «${id}».`)),
  medicion: falta,
};
