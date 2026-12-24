#include <print>
#include "contar.h"
#include "epocas.h"
#include "peligro.h"
#include "reloj.h"
#include "reposo.h"

constexpr int cambios = 128;

std::atomic<int> acabadas = 0;  // Tandas que ha terminado el hilo 0.
thread_local int tandas = 0;    // Tandas en las que ha entrado este hilo.

// region: publicar
// El hilo 0 cambia los precios 128 veces. Los demás leen mientras tanto.
template <class Manera>
auto cambia(Manera& m) {
    return [&m](int h) {
        const int esta = ++tandas;
        if (h == 0) {
            for (int k = 0; k < cambios; ++k) m.publica(new Tarifas(k));
            ++acabadas;
            return;
        }
        if constexpr (requires { m.llega(h); }) m.llega(h);
        while (acabadas < esta) {
            for (int k = 0; k < 10; ++k)
                m.lee(h, [](const Tarifas& t) { return t.desayuno; });
            if constexpr (requires { m.descansa(h); }) m.descansa(h);
        }
        if constexpr (requires { m.se_va(h); }) m.se_va(h);
    };
}
// endregion

int main() {
    Contando contando;
    ConPeligro<Propia> peligro;
    ConPeligro<Ajena> peligro_ajena;
    ConEpocas<Propia> epocas;
    ConEpocas<Ajena> epocas_ajena;
    ConReposo reposo;
    const std::vector<const char*> nombres = {
        "contar referencias", "punteros de peligro",
        "  con barrera ajena", "épocas",
        "  con barrera ajena", "reposo"};
    std::vector<std::vector<double>> tabla;
    for (int hilos : {1, 4, 8}) {
        acabadas = 0;
        tabla.push_back(compara(
            hilos, {cambia(contando), cambia(peligro),
                    cambia(peligro_ajena), cambia(epocas),
                    cambia(epocas_ajena), cambia(reposo)}, false));
    }
    std::println("{:<22}{:>12}{:>12}{:>12}", "", "sin lectores",
                 "3 lectores", "7 lectores");
    for (std::size_t m = 0; m < nombres.size(); ++m)
        std::println("{:<22}{:>12.0f}{:>12.0f}{:>12.0f}", nombres[m],
                     tabla[0][m] / cambios, tabla[1][m] / cambios,
                     tabla[2][m] / cambios);
}
