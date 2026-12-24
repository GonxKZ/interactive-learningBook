// La imagen con la que se comparan las demás.
#include "caminos.hpp"
#include "guardar.hpp"

int main() {
    Cuenta cuenta;
    const Cuarto cuarto = cuarto_con_lampara(1);
    const Imagen buena = pinta(cuarto, 65536, {.ruleta = true}, cuenta, 999);
    guarda(buena, "buena.luz");
    ensenar(buena, 0.8F);
    std::printf("65536 caminos por punto, %.0f millones de rayos\n", static_cast<double>(cuenta.rayos) / 1e6);
}
