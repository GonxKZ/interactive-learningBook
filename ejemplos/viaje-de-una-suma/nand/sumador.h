// Un sumador de float hecho solo con NAND, para números positivos o cero.
typedef unsigned cables;  // hasta 32, uno en cada bit

enum { ORDENAR, ALINEAR, SUMAR, REDONDEAR, PARTES };
static int parte;         // de qué parte es la puerta que toca
static cables ancho = 1;  // qué cables tienen puerta en este paso
static cables nand(cables a, cables b);

static cables no(cables a) { return nand(a, a); }
static cables y(cables a, cables b) { return no(nand(a, b)); }
static cables o(cables a, cables b) { return nand(no(a), no(b)); }

// region: elige
// Una Y para cada entrada y una O. `cual` es el mismo valor, repetido.
static cables elige(cables cual, cables si_uno, cables si_cero) {
    return nand(nand(si_uno, cual), nand(si_cero, no(cual)));
}
// endregion

// region: cascada
// Un sumador completo por columna. Su acarreo entra en la siguiente.
static cables cascada(cables a, cables b, cables acarreo, int columnas) {
    cables total = 0;
    for (int i = 0; i < columnas; i++, a >>= 1, b >>= 1) {
        cables n1 = nand(a, b), media = nand(nand(a, n1), nand(b, n1));
        cables n2 = nand(media, acarreo);
        total |= nand(nand(media, n2), nand(acarreo, n2)) << i;
        acarreo = nand(n1, n2);
    }
    return total | acarreo << columnas;
}
// endregion

static cables alguno(cables a, int cuantos) {
    cables hay = a & 1;
    for (int i = 1; i < cuantos; i++) hay = o(hay, a >> i & 1);
    return hay;
}

static cables todos(cables bit) { return -bit; }  // un cable, repartido

static cables sumar(cables a, cables b) {
    parte = ORDENAR;
    // region: ordenar
    ancho = 0x7fffffff;
    cables no_b = no(b);
    ancho = 1;
    // a - b. Si sale acarreo, a >= b.
    cables cabe = todos(cascada(a, no_b, 1, 31) >> 31);
    ancho = 0x7fffffff;
    cables mayor = elige(cabe, a, b), menor = elige(cabe, b, a);
    // endregion

    parte = ALINEAR;
    // region: alinear
    ancho = 0xff;
    cables no_exponente = no(menor >> 23);
    ancho = 1;
    cables distancia = cascada(mayor >> 23, no_exponente, 1, 8);
    cables grande = (mayor & 0x7fffff) | alguno(mayor >> 23, 8) << 23;
    cables chico = (menor & 0x7fffff) | alguno(menor >> 23, 8) << 23;
    chico <<= 1;  // un sitio de más, para redondear
    cables resto = 0;
    for (int k = 0; k < 5; k++) {
        ancho = 1;
        cables mover = distancia >> k & 1;
        int salta = 1 << k;
        resto = o(resto, y(mover, alguno(chico, salta)));
        ancho = 0x1ffffff;
        chico = elige(todos(mover), chico >> salta, chico);
    }
    ancho = 1;
    cables lejos = alguno(distancia >> 5, 3);
    resto = o(resto, y(lejos, alguno(chico, 25)));
    ancho = 0x1ffffff;
    chico = y(chico, no(todos(lejos)));
    // endregion

    parte = SUMAR;
    // region: sumar
    ancho = 1;
    cables suma = cascada(grande, chico >> 1, 0, 24);
    // endregion

    parte = REDONDEAR;
    // region: redondear
    cables paso = suma >> 24, tirado = chico & 1;
    cables mitad = elige(paso, suma & 1, tirado);
    resto = elige(paso, o(tirado, resto), resto);
    ancho = 0x7fffff;
    cables fraccion = elige(todos(paso), suma >> 1, suma);
    ancho = 1;
    cables arriba = y(mitad, o(resto, fraccion & 1));
    cables exponente = cascada(mayor >> 23, 0, paso, 8) & 0xff;
    return cascada(exponente << 23 | fraccion, 0, arriba, 31) & 0x7fffffff;
    // endregion
}
