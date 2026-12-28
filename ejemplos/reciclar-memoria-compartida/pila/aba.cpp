#include <print>
#include <semaphore>
#include <thread>
#include "peligro.h"

Nodo* const abajo = new Nodo{1};
Nodo* const arriba = new Nodo{2, abajo};
std::atomic<Nodo*> cima = arriba;

// region: reparto
template <class Tira>
void reparte(const char* nombre, Tira tira) {
    std::binary_semaphore mirando{0}, cambiada{0};
    std::jthread ana([&] {
        Nodo* vieja = cima.load();
        anuncios[1].mira = vieja;
        Nodo* detras = vieja->sig;
        mirando.release();
        cambiada.acquire();  // Ana se queda aquí parada.
        const bool cambia = cima.compare_exchange_strong(vieja, detras);
        std::println("{}: Ana {}", nombre,
                     cambia ? "cambia la cima por un nodo liberado"
                            : "ve que la cima es otra");
        anuncios[1].mira = nullptr;
    });
    mirando.acquire();
    Nodo* a = cima.load();
    Nodo* b = a->sig;
    cima = nullptr;  // Blas saca los dos…
    tira(b);
    tira(a);
    cima = new Nodo{3};  // …y mete uno nuevo.
    cambiada.release();
}
// endregion

int main() {
    // region: main
    reparte("con delete", [](Nodo* n) { delete n; });
    cima = new Nodo{2, new Nodo{1}};
    reparte("retirando ", [](Nodo* n) {
        retira(n);
        revisa();
    });
    // endregion
    delete cima.load();
    revisa();
    std::println("sin liberar {}", retirados.size());
}
