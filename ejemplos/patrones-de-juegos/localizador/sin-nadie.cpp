#include "audio.hpp"

// region: nulo
static Audio* audio = nullptr;  // sin objeto de relleno

void crea_el_menu() { audio->suena(1); }

int main() {
    crea_el_menu();  // el audio se registraba en la línea de abajo
}
// endregion
