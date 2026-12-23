/** El dibujo de `lab02/cache`, con las cachés de este simulador y la lista de direcciones que escribe el lector. */
import { mesaDelSimulador } from '#dominio/instrumentos/ins-simulador-de-cache/instrumento.ts';
import { Vista } from '#ui/laboratorios/lab02/cache/Vista.tsx';
import { viajes } from '#ui/laboratorios/lab02/cache/viajes.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';

export default registrarVista(mesaDelSimulador, { Vista, viajes, ajustes });
