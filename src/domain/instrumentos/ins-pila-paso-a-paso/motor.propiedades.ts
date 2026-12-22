import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaPila } from './instrumento.ts';

// Solo hay una acción, y todos los estados de sus escenas los recorre ya `mesas.propiedades.ts`. Aquí se busca lo que
// pasa al insistir cuando el programa ha acabado, y para eso sobra con unas pocas historias.
probarAccionesDelLector(mesaDeLaPila, fc.constant({ tipo: 'ejecutar' } as const), { historias: 25 });
