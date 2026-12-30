#include <atomic>
#include <print>
#include <thread>
#include "tarifas.h"

// region: compartida
std::atomic<Tarifas*> vigente = tarifa_nueva(0);

void sube_los_precios(int veces) {
    for (int k = 1; k <= veces; ++k) {
        Tarifas* vieja = vigente.exchange(tarifa_nueva(k));
        delete vieja;
    }
}
// endregion

int main() {
    std::atomic<bool> cerrado = false;
    long cobrados = 0, mal = 0;
    Tarifas peor{};
    // region: caja
    std::jthread caja([&] {
        while (!cerrado) {
            Tarifas* t = vigente.load();
            Tarifas nota = *t;
            ++cobrados;
            if (nota.cafe + nota.tostada != nota.desayuno) {
                ++mal;
                peor = nota;
            }
        }
    });
    // endregion
    sube_los_precios(5'000'000);
    cerrado = true;
    caja.join();
    std::println("desayunos cobrados: {}", cobrados);
    std::println("notas que no suman: {}", mal);
    std::println("la última: {} + {} = {}", peor.cafe, peor.tostada,
                 peor.desayuno);
}
