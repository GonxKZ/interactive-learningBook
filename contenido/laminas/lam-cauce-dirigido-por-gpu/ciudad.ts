/**
 * Un fotograma de la ciudad del capítulo, con la cámara quieta en la calle. Lo ha sacado de
 * `ejemplos/dibujo-dirigido-por-gpu/ciudad` un programa que dibuja lo mismo y después lee de la tarjeta lo que ha
 * quedado en ella: las listas que ha llenado el descarte y la imagen.
 */

/** Lo que le ha pasado a un objeto en la primera fase: no cae en la pantalla, queda en duda o se dibuja. */
export type Suerte = 'fuera' | 'duda' | 'pasa';
const SUERTE: Readonly<Record<string, Suerte>> = { '.': 'fuera', d: 'duda', p: 'pasa' };

/** La de los 40 000, por orden y con cuántos seguidos la tienen igual. Pasa el que dibuja algún grupo. */
const SUERTES =
  '5585.3p3.3d4.2d768.3pd3.3d2.p19d739.p5.d5.d2p2d2.4d.p36d721.3p3.3d4.2dp3dp59d704.3pd3.3d2.p83d675.p4.pd' +
  '5.d2p2d2.4d.101d657.3p3.3d4.2dp127d640.3pd3.3d2.148d611.p4.pd5.dp3d2.4d.165d593.3p3.3d4.2dp191d563.p12.' +
  '3pd3.3d2.212d547.p4.pd5.dp3d.p4d.229d529.3p3.3d4.2dp255d499.p12.3pd3.3d2.276d482.2p4.pd5.dp3d2.4d.293d' +
  '465.3p3.3d4.67d2p14dp16dp221d435.p5.p6.4p3.3d2.4dpdp15dp15d2p12d2pdp12d4p12d2p254d418.2p4.2d5.d4p.p4d.5d' +
  '4p12d4p12d4p12d4p12dpd2p15dp14d2p14dp175d2p14d2p14d2p14d2p12d401.3p3.3p4.d5p3d3p2dpd6pd8pd6p3d6p3d4p3d3p' +
  '5d5p3d3p2dp3d4p3d3p5d2pd2p3d3p2dp2dp2d2p3d3p2dp2d5p3d3p2dp2d5p3d3p2dp2d5p3d3p2dp2d5p3d3pd2pd6p3d3pd2pd6p' +
  '3d3pd2pd6p3d3pd2pd6p3d3pd2pd6p3d3pd9p3d13p3d4pdpd6p3d4pd2pd5p3d4pdp2d6p2d13p3d6pd7p2d3pd5p400.2p.4p6.p2d' +
  '7p3dp2d2pd7p3dp2d2pd7p3d3p3d7p9d7p6dp2d7p3dp2dp2d3pd3p3dp2dp2d7p3dp2dp2d2p2d3p3dp2d2pd7p3d2pdp2d7p3d2pd' +
  '2pd7p3d2pd2pd7p3d2pd2pd7p3d2pd2pd7p3d2pd2pd7p3dp2d10p3d4pd8p3d13p3d2pd11p2d13p3d2pdp2d12pdp2d7pdpdp2d10p' +
  '3d2pd3p416.2p.p3d6.3d4p12d4p12d4p12d4p12d4p14d2p12dpd2p15dp15dp189dp14d2p14d2p14d432.2p.2p2d6.2d.4p12d3p' +
  '14dp14d2pdp12d4p13d2p16dp13dp238d448.2p.p.2d6.2d.pd2p13dp47dp270d464.2p3.2d6.dp.2dp4dp4dp307d481.p3.pd6.' +
  'd2.2dp4d.4d.291d497.p4.d6.d2.2dp4d.p3d.275d513.p4.p6.p2.pd2p3d2.2d2.259d529.p14.pd2p3d2.2d2.243d560.pd2p' +
  '3d2.2p2.227d576.pd2p3d6.211d592.2p.p3d6.195d608.2p.p3d6.2dp176d624.2p.2p2d6.2d.160d640.2p.p.2d6.2d.2dp4d' +
  'p4dp131d656.2p3.2d6.dp.2dp4d.4d.115d673.p4.d6.d2.2dp4d.4d.99d689.p4.d6.d2.2dp4d.p2dp.83d705.p4.p6.p2.pd' +
  '2p3d2.2d2.67d721.p14.pd2p3d2.2d2.51d752.pd2p3d2.2p2.35d768.pd2p3d6.19d784.2p.p3d6.3d1600.';
export const SUERTE_DE_CADA_UNO: readonly Suerte[] = [...SUERTES.matchAll(/(\d*)([.dp])/gu)].flatMap(
  ([, cuantos = '', cual = '']) =>
    Array.from({ length: cuantos === '' ? 1 : Number(cuantos) }, () => SUERTE[cual] ?? 'fuera'),
);

/** Lo que se ve de un objeto: una fachada, o el tronco y la copa de un árbol. */
export interface Trozo {
  /** El número que hay en la imagen, que es el del objeto más uno: el cero es que no hay nada. */
  readonly numero: number;
  readonly que: 'frente' | 'lado' | 'tronco' | 'copa';
  /** Metros hasta la cámara. */
  readonly lejos: number;
  /** De 0 a 1, desde la esquina de abajo a la izquierda de la pantalla. */
  readonly contorno: readonly (readonly [x: number, y: number])[];
}
const QUE = { f: 'frente', l: 'lado', t: 'tronco', c: 'copa' } as const;
const esQue = (letra: string): letra is keyof typeof QUE => letra in QUE;

/**
 * La imagen, de lo más lejano a lo más cercano. En lugar de un número por píxel guarda el contorno de cada cosa, y
 * pintadas por orden aciertan 99 píxeles de cada cien. Faltan las más pequeñas, que están todas al fondo.
 */
const LA_VISTA = `
19700 f 403 424,442 457,442 457,575 425,576
19699 f 382 421,441 456,441 456,580 422,580
20497 f 382 484,441 518,441 518,565 484,566
19683 f 322 412,440 453,440 454,596 413,596
19667 f 262 398,439 449,439 449,538 398,538
20465 f 262 490,439 541,439 540,566 490,567
19652 f 224 385,438 446,438 446,549 386,549
19652 l 224 446,438 448,438 448,540 446,549
19651 f 202 375,437 443,437 443,527 376,528
19651 l 202 443,437 445,438 446,519 443,527
20449 f 202 497,437 563,437 562,714 497,715
20449 l 202 497,437 494,438 494,689 497,715
19636 f 164 351,434 436,434 436,589 352,590
19636 l 164 436,434 440,436 440,572 436,589
20434 f 164 503,434 586,434 585,677 503,678
20434 l 164 503,434 499,436 499,650 503,678
19635 f 142 331,432 430,432 431,662 333,664
19635 l 142 430,432 436,434 436,632 431,662
20433 f 142 509,432 605,432 604,578 509,580
20433 l 142 509,432 504,434 504,561 509,580
19620 f 105 273,426 414,426 416,1000 279,1000
19620 l 105 414,426 424,430 426,906 417,1000 416,1000
20418 f 105 525,427 660,427 657,854 525,859
20418 l 105 525,427 515,430 515,784 525,859
19625 c 92 428,439 422,452 421,465 424,478 430,491 436,478 440,465 438,452 432,439
20422 c 92 508,437 504,448 503,458 505,468 509,479 513,468 515,458 515,448 511,437
19619 f 83 211,420 396,420 397,649 214,652
19619 l 83 396,420 413,426 414,602 397,649
20417 f 83 542,420 718,421 714,876 542,882
20417 l 83 542,420 526,426 525,784 542,882
20421 c 78 514,435 510,448 509,460 511,472 516,485 521,472 524,460 523,448 518,435
19604 f 47 0,388 309,389 314,1000 0,1000
19604 l 47 309,389 373,412 376,1000 314,1000
20402 f 47 626,391 997,392 983,1000 623,1000
20402 l 47 626,391 565,412 564,921 580,1000 623,1000
19610 c 46 389,423 384,439 384,456 386,472 390,489 395,472 397,456 396,439 392,423
20407 c 46 545,428 537,449 536,470 540,490 548,511 556,490 561,470 559,449 551,428
19609 t 33 348,388 348,426 362,426 362,388
20406 t 33 576,390 576,426 589,426 589,390
19609 c 32 348,426 330,463 326,501 337,538 356,575 374,538 384,501 380,463 362,426
20406 c 32 576,426 558,463 555,500 564,536 582,572 600,536 610,500 607,463 589,426
19603 l 28 0,279 304,387 309,1000 0,1000
20401 f 28 944,278 1000,278 1000,1000 929,1000
20401 l 28 944,278 631,389 628,1000 929,1000
19608 t 19 254,342 255,398 273,398 272,342
20405 t 19 657,346 656,411 681,411 682,346
19608 c 19 255,398 232,452 228,507 242,561 266,615 289,561 300,507 296,452 273,398
20405 c 19 656,411 624,476 618,540 635,604 666,668 700,604 719,540 713,476 681,411
`;
export const VISTA: readonly Trozo[] = LA_VISTA.trim()
  .split('\n')
  .flatMap((linea) => {
    const [numero = '', que = '', lejos = '', ...puntos] = linea.split(' ');
    if (!esQue(que)) return [];
    const contorno = puntos.map((punto) => {
      const [x = NaN, y = NaN] = punto.split(',').map(Number);
      return [x / 1000, y / 1000] as const;
    });
    return [{ numero: Number(numero), que: QUE[que], lejos: Number(lejos), contorno }];
  });
