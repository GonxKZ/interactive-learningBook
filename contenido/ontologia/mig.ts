import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mig',
  nombre: 'MIG',
  ingles: 'multi-instance GPU',
  variantes: ['multi-instance GPU', 'instancias de una GPU'],
  necesidad:
    'Hay trabajos que no llenan una GPU de centro de datos. Si se juntan varios en la misma, cada uno frena a los otros sin querer.',
  definicion:
    'Función de algunas GPU de NVIDIA que las divide en hasta siete partes. Cada parte tiene sus SM, su trozo de L2 y su memoria, y el programa la ve como una GPU más pequeña.',
  frontera:
    'Está en algunas tarjetas de centro de datos y profesionales, desde Ampere. Las GeForce no la tienen.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [{ termino: 'sm', vinculo: 'presupone', explicacion: 'Es una de las cosas que se reparten.' }],
  citas: [{ recurso: '17-2026-nvidia-mig-user-guide', lugar: 'págs. 7 a 9' }],
});
