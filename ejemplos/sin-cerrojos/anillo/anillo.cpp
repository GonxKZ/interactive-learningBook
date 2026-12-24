#include <cstdlib>
#include <print>
#include "cerrojo.h"
#include "reloj.h"

constexpr long tanda = 5'000;

// region: pasa
// El hilo 0 mete del 0 al 4999 y el 1 los saca y mira que estén todos.
template <class Cola>
void pasa(Cola& cola, int h) {
    for (long k = 0, v = 0; k < tanda; ++k) {
        if (h == 0) {
            while (!cola.mete(k)) _mm_pause();
        } else {
            while (!cola.saca(v)) _mm_pause();
            if (v != k) std::abort();
        }
    }
}
// endregion

int main() {
    ColaConCerrojo con_cerrojo;
    Anillo anillo;
    AnilloConCopia con_copia;
    long pasados = 0;
    auto sumas = compara(2, {[&](int h) { pasa(con_cerrojo, h); },
                             [&](int h) { pasa(anillo, h); },
                             [&](int h) {
                                 pasa(con_copia, h);
                                 if (h == 0) pasados += tanda;
                             }});
    std::println("                      sumas por dato");
    std::println("cola con cerrojo     {:>6.0f}", sumas[0] / tanda);
    std::println("anillo               {:>6.0f}", sumas[1] / tanda);
    std::println("anillo con copia     {:>6.0f}", sumas[2] / tanda);
    std::println("\nCon la copia, mirar el número del otro:");
    std::println("quien mete, una vez cada {} datos",
                 pasados / con_copia.mira_quien_mete);
    std::println("quien saca, una vez cada {}",
                 pasados / con_copia.mira_quien_saca);
}
