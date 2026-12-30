// Mueve la caja y escribe el volcado: ./avanza CUANTAS PASOS [un-bit | al-reves]
#include <string_view>

#include "caja.cuh"

int main(int cuantos, char **argumentos) {
    int n = std::atoi(argumentos[1]), pasos = std::atoi(argumentos[2]);
    std::string_view que = cuantos > 3 ? argumentos[3] : "";
    std::vector<Movil> todas = partida(n);
    // region: un-bit
    if (que == "un-bit") todas[0].x = std::nextafter(todas[0].x, 0.0f);
    // endregion
    Caja caja(todas);
    caja.al_reves = que == "al-reves";
    for (int k = 0; k < pasos; ++k) caja.un_paso();
    volcar(caja.bajar());
}
