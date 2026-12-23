import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab05',
  titulo: 'Leer y escribir cualquier declaración',
  resumen:
    'Un analizador de C y C++ que se puede ver trabajar: del texto al árbol, del árbol a la frase en español, y de la frase otra vez al código.',
  mesas: ['declaraciones'],
  previstas: ['categorias', 'deduccion'],
};

export default portada;
