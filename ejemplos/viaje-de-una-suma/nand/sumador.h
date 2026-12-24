// Un sumador de float hecho solo con NAND. Vale para dos números positivos o cero.
typedef unsigned hilos;  // hasta 32 cables, uno por bit

static hilos ancho = 1;  // qué cables tienen puerta en este paso
static hilos nand(hilos a, hilos b);

static hilos no(hilos a) { return nand(a, a); }
static hilos y(hilos a, hilos b) { return no(nand(a, b)); }
static hilos o(hilos a, hilos b) { return nand(no(a), no(b)); }

// region: elige
// Una Y para cada entrada y una O. `cual` lleva el mismo valor en todos sus cables.
static hilos elige(hilos cual, hilos si_uno, hilos si_cero) {
    return nand(nand(si_uno, cual), nand(si_cero, no(cual)));
}
// endregion

// region: cascada
// Un sumador completo por columna. Cada acarreo entra en la columna siguiente.
static hilos cascada(hilos a, hilos b, hilos acarreo, int columnas) {
    hilos total = 0;
    for (int i = 0; i < columnas; i++, a >>= 1, b >>= 1) {
        hilos n1 = nand(a, b), media = nand(nand(a, n1), nand(b, n1));
        hilos n2 = nand(media, acarreo);
        total |= nand(nand(media, n2), nand(acarreo, n2)) << i;
        acarreo = nand(n1, n2);
    }
    return total | acarreo << columnas;
}
// endregion

static hilos alguno(hilos a, int cuantos) {
    hilos hay = a & 1;
    for (int i = 1; i < cuantos; i++) hay = o(hay, a >> i & 1);
    return hay;
}

static hilos todos(hilos bit) { return -bit; }  // el mismo cable, repartido

static hilos sumar(hilos a, hilos b) {
    // region: ordenar
    ancho = 0x7fffffff;
    hilos no_b = no(b);
    ancho = 1;
    hilos cabe = todos(cascada(a, no_b, 1, 31) >> 31);  // a - b, y si sale acarreo, a >= b
    ancho = 0x7fffffff;
    hilos mayor = elige(cabe, a, b), menor = elige(cabe, b, a);
    // endregion

    // region: alinear
    ancho = 0xff;
    hilos no_exponente = no(menor >> 23);
    ancho = 1;
    hilos distancia = cascada(mayor >> 23, no_exponente, 1, 8);
    hilos grande = (mayor & 0x7fffff) | alguno(mayor >> 23, 8) << 23;
    hilos chico = ((menor & 0x7fffff) | alguno(menor >> 23, 8) << 23) << 1;  // un sitio de más
    hilos resto = 0;
    for (int k = 0; k < 5; k++) {
        ancho = 1;
        hilos mover = distancia >> k & 1;
        int salta = 1 << k;
        resto = o(resto, y(mover, alguno(chico, salta)));
        ancho = 0x1ffffff;
        chico = elige(todos(mover), chico >> salta, chico);
    }
    ancho = 1;
    hilos lejos = alguno(distancia >> 5, 3);
    resto = o(resto, y(lejos, alguno(chico, 25)));
    ancho = 0x1ffffff;
    chico = y(chico, no(todos(lejos)));
    // endregion

    // region: sumar
    ancho = 1;
    hilos suma = cascada(grande, chico >> 1, 0, 24);
    // endregion

    // region: redondear
    hilos paso = suma >> 24, tirado = chico & 1;
    hilos mitad = elige(paso, suma & 1, tirado);
    resto = elige(paso, o(tirado, resto), resto);
    ancho = 0x7fffff;
    hilos fraccion = elige(todos(paso), suma >> 1, suma);
    ancho = 1;
    hilos arriba = y(mitad, o(resto, fraccion & 1));
    hilos exponente = cascada(mayor >> 23, 0, paso, 8) & 0xff;
    return cascada(exponente << 23 | fraccion, 0, arriba, 31) & 0x7fffffff;
    // endregion
}
