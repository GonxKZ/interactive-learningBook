#include <print>
#include <semaphore>
#include <thread>
#include "contar.h"
#include "epocas.h"
#include "peligro.h"
#include "reposo.h"

constexpr int cambios = 10'000;

// region: dormido
// La caja 1 se duerme con unas tarifas en la mano. El dueño sigue.
template <class Manera>
void duerme(const char* nombre) {
    const long antes = vivas;
    Manera m;
    std::binary_semaphore leyendo{0}, despierta{0};
    std::jthread caja([&] {
        if constexpr (requires { m.llega(1); }) m.llega(1);
        m.lee(1, [&](const Tarifas& t) {
            leyendo.release();
            despierta.acquire();
            return t.desayuno;
        });
        if constexpr (requires { m.se_va(1); }) m.se_va(1);
    });
    leyendo.acquire();
    for (int k = 1; k <= cambios; ++k) m.publica(new Tarifas(k));
    const long dormida = vivas - antes - 1;  // Todas menos la vigente.
    despierta.release();
    caja.join();
    for (int k = 1; k <= 100; ++k) m.publica(new Tarifas(k));
    std::println("{:<22}{:>14}{:>16}", nombre, dormida,
                 vivas - antes - 1);
}
// endregion

int main() {
    std::println("{:<22}{:>14}{:>16}", "", "mientras duerme",
                 "al despertar");
    duerme<Contando>("contar referencias");
    duerme<ConPeligro<Propia>>("punteros de peligro");
    duerme<ConEpocas<Propia>>("épocas");
    duerme<ConReposo>("reposo");
    std::println("cada una ocupa {} bytes", sizeof(Tarifas));
}
