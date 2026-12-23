#include "reserva.hpp"

// region: tercera
int main() {
    Reserva<5> r;
    Chispa* mala = r.enciende({1, 1, 0, 0, 0xFF0000}, 60);
    r.apaga(*mala);
    r.apaga(*mala);
    r.enciende({1, 1, 0, 0, 0xFF0000}, 60);  // la roja
    r.enciende({9, 9, 0, 0, 0x0000FF}, 60);  // la azul, en el mismo sitio
    r.enciende({5, 5, 0, 0, 0x00FF00}, 60);  // ¿y la verde?
}
// endregion
