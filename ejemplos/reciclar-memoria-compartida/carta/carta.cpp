#include <numeric>
#include <print>
#include "contar.h"
#include "epocas.h"
#include "peligro.h"
#include "reloj.h"

constexpr int lecturas = 50;

struct SinProteger {
    std::atomic<Tarifas*> vigente = new Tarifas(0);
    template <class F>
    auto lee(int, F usa) { return usa(*vigente.load(acquire)); }
};

int main() {
    SinProteger nada;
    Contando contando;
    ConPeligro<Propia> peligro;
    ConEpocas<Propia> epocas;
    // region: lecturas
    // Sumar la carta entera, cincuenta veces.
    auto suma = [](auto& manera) {
        return [&manera](int h) {
            long total = 0;
            for (int k = 0; k < lecturas; ++k)
                total += manera.lee(h, [](const Tarifas& t) {
                    return std::accumulate(t.precios.begin(),
                                           t.precios.end(), 0L);
                });
            asm volatile("" : : "r"(total));
        };
    };
    // endregion
    const std::vector<const char*> nombres = {
        "sin proteger", "contar referencias", "punteros de peligro",
        "épocas"};
    std::vector<std::vector<double>> tabla;
    for (int hilos : {1, 2, 8})
        tabla.push_back(compara(hilos, {suma(nada), suma(contando),
                                        suma(peligro), suma(epocas)},
                                true));
    std::println("{:<22}{:>8}{:>9}{:>9}", "", "1 hilo", "2 hilos",
                 "8 hilos");
    for (std::size_t m = 0; m < nombres.size(); ++m)
        std::println("{:<22}{:>8.0f}{:>9.0f}{:>9.0f}", nombres[m],
                     tabla[0][m] / lecturas, tabla[1][m] / lecturas,
                     tabla[2][m] / lecturas);
}
