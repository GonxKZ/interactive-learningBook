/** Programas en los que se ve bien algo de la representación intermedia. Las pruebas comprueban que pasa. */

/** Las variables que solo sirven dentro de cada vuelta piden phi en la forma mínima, y nadie las lee. */
export const PHI_DE_SOBRA = `fn reparte(n: Ent) -> Ent {
    var total = 0;
    var resto = 0;
    var tercio = 0;
    para i en 0..n {
        resto = i % 3;
        tercio = i / 3;
        si resto == 0 {
            total = total + tercio;
        }
    }
    devuelve total;
}

fn principal() {
    escribe(texto(reparte(10)));
}
`;

/** Mientras no se copie `cuadrado` dentro, no se ve que se hace dos veces la misma cuenta. */
export const IMPORTA_EL_ORDEN = `fn cuadrado(x: Num) -> Num {
    devuelve x * x;
}

fn distancia(x: Num, y: Num) -> Num {
    sea lejos = cuadrado(x) + cuadrado(y) > 1.0;
    si lejos {
        devuelve raiz(cuadrado(x) + cuadrado(y));
    }
    devuelve 1.0;
}

fn principal() {
    escribe(texto(distancia(3.0, 4.0)));
}
`;

/** `c` y `d` solo hacen falta en la segunda rama, pero un intervalo seguido los da por ocupados en la primera. */
export const CON_HUECOS = `fn elige(b: Bool, a: Ent, c: Ent, d: Ent) -> Ent {
    si b {
        sea doble = a * 2;
        sea triple = a * 3;
        devuelve (doble + triple) * (a + doble) + triple;
    }
    devuelve c * d + c;
}

fn principal() {
    escribe(texto(elige(cierto, 2, 3, 4)));
}
`;
