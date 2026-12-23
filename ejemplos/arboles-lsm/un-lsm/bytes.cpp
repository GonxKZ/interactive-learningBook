#include "lsm.hpp"

int main() {
    por_bloque = 4;
    Escritor tabla;
    for (Entrada e : {Entrada{10, 7}, {20, 3}, {30, BORRADA}, {40, 9},
                      {50, 1}, {60, 5}})
        tabla.pon(e);
    tabla.cierra();
}
