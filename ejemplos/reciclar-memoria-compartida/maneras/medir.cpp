#include <print>
#include "contar.h"
#include "epocas.h"
#include "peligro.h"
#include "reloj.h"
#include "reposo.h"

constexpr int lecturas = 500;

struct SinProteger {
    std::atomic<Tarifas*> vigente = new Tarifas(0);
    template <class F>
    auto lee(int, F usa) { return usa(*vigente.load(acquire)); }
};

int main() {
    SinProteger nada;
    ConCerrojo cerrojo;
    Contando contando;
    ConPeligro<Propia> peligro;
    ConPeligro<Ajena> peligro_ajena;
    ConEpocas<Propia> epocas;
    ConEpocas<Ajena> epocas_ajena;
    ConReposo reposo;
    // region: lecturas
    // Quinientos desayunos seguidos, y a lo suyo.
    auto cobra = [](auto& manera) {
        return [&manera](int h) {
            long caja = 0;
            for (int k = 0; k < lecturas; ++k)
                caja += manera.lee(
                    h, [](const Tarifas& t) { return t.desayuno; });
            if constexpr (requires { manera.descansa(h); })
                manera.descansa(h);
            asm volatile("" : : "r"(caja));
        };
    };
    // endregion
    const std::vector<const char*> nombres = {
        "sin proteger",       "cerrojo de lectores",
        "contar referencias", "punteros de peligro",
        "  con barrera ajena", "épocas",
        "  con barrera ajena", "reposo"};
    std::vector<std::vector<double>> tabla;
    for (int hilos : {1, 2, 4, 8})
        tabla.push_back(compara(
            hilos, {cobra(nada), cobra(cerrojo), cobra(contando),
                    cobra(peligro), cobra(peligro_ajena), cobra(epocas),
                    cobra(epocas_ajena), cobra(reposo)}, true));
    std::println("{:<22}{:>8}{:>9}{:>9}{:>9}", "", "1 hilo", "2 hilos",
                 "4 hilos", "8 hilos");
    for (std::size_t m = 0; m < nombres.size(); ++m) {
        std::print("{:<22}", nombres[m]);
        for (std::size_t c = 0; c < tabla.size(); ++c)
            std::print("{:>{}.1f}", tabla[c][m] / lecturas, c ? 9 : 8);
        std::println();
    }
    std::println("¿contar referencias sin cerrojos? {}",
                 std::atomic<std::shared_ptr<Tarifas>>{}.is_lock_free()
                     ? "sí" : "no");
}
