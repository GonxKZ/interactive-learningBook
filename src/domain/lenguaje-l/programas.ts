/**
 * Los programas de L que el libro usa de ejemplo. Lo que escribe cada uno está comprobado con las tres
 * implementaciones y con el prototipo de la especificación.
 */

/** Cuentas, textos y un bucle. */
export const HOLA = `fn cuadrado(n: Ent) -> Ent {
    devuelve n * n;
}

fn principal() {
    var suma = 0;
    para i en 1..11 {
        suma = suma + cuadrado(i);
    }
    escribe("suma de cuadrados: " ++ texto(suma));
    escribe("raíz de 2: " ++ texto(raiz(2.0)));
    escribe("7 / -2 = " ++ texto(7 / -2) ++ ", 7 % -2 = " ++ texto(7 % -2));
    escribe("0.1 + 0.2 = " ++ texto(0.1 + 0.2));
    escribe("1.0 / 0.0 = " ++ texto(1.0 / 0.0));
    escribe(texto(no 1 == 2));
}
`;

/** Dos funciones que comparten cada una su variable. */
export const CONTADOR = `fn contador() -> fn() -> Ent {
    var n = 0;
    devuelve fn() -> Ent {
        n = n + 1;
        devuelve n;
    };
}

fn principal() {
    sea a = contador();
    sea b = contador();
    a();
    a();
    sea ra = a();
    sea rb = b();
    escribe("a: " ++ texto(ra) ++ ", b: " ++ texto(rb));
}
`;

/** Tres reglas que mueven partículas: caen, avanzan y rebotan en el suelo. */
export const REGLAS = `sea G = 9.8;
sea REBOTE = 0.9;

regla gravedad(p: Particula, dt: Num) -> Particula {
    devuelve p con { vy: p.vy - G * dt };
}

regla mueve(p: Particula, dt: Num) -> Particula {
    devuelve p con {
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        edad: p.edad + 1,
    };
}

regla suelo(p: Particula, dt: Num) -> Particula {
    si p.y < RADIO {
        devuelve p con { y: RADIO, vy: -p.vy * REBOTE };
    }
    devuelve p;
}
`;

/** Una función usa la variable que se veía donde se escribió, no la que hay donde se llama. */
export const AMBITO_LEXICO = `sea a = "global";

fn principal() {
    sea muestra = fn() {
        escribe(a);
    };
    muestra();
    sea a = "bloque";
    muestra();
    escribe(a);
}
`;

/** Escribe el mayor `Ent` y falla al sumarle uno. */
export const DESBORDA = `fn principal() {
    var m = 9223372036854775807;
    escribe(texto(m));
    m = m + 1;
}
`;

/** Da 998 000 vueltas de dentro y 1000 de fuera y acaba. */
export const PRESUPUESTO_JUSTO = `fn principal() {
    var s = 0;
    para i en 0..1000 {
        para j en 0..998 {
            s = s + 1;
        }
    }
    escribe(texto(s));
}
`;

/** Gasta el millón de unidades y se detiene. */
export const PRESUPUESTO_AGOTADO = `fn principal() {
    var s = 0;
    para i en 0..1000 {
        para j en 0..999 {
            s = s + 1;
        }
    }
    escribe(texto(s));
}
`;
