import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { acciones } from './_pruebas/acciones.ts';
import { mesaDeRaft } from './mesa.ts';

probarAccionesDelLector(mesaDeRaft, acciones, { historias: 60 });
