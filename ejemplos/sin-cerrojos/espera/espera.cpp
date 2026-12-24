#include <print>
#include "pilas.h"
#include "reloj.h"

// region: con-espera
class PilaConEspera {
    std::atomic<Nodo*> cima{nullptr};

    // Un rato que se dobla con cada fallo, hasta 256 pausas.
    static void espera(int& pausas) {
        for (int k = 0; k < pausas; ++k) _mm_pause();
        pausas = std::min(2 * pausas, 256);
    }

public:
    void mete(Nodo* nuevo) {
        int pausas = 2;
        nuevo->sig = cima.load(relaxed);
        while (!cima.compare_exchange_weak(nuevo->sig, nuevo,
                                           release, relaxed)) {
            espera(pausas);
            nuevo->sig = cima.load(relaxed);
        }
    }

    Nodo* saca() {
        int pausas = 2;
        Nodo* vieja = cima.load(acquire);
        while (vieja != nullptr &&
               !cima.compare_exchange_weak(vieja, vieja->sig,
                                           acquire, relaxed)) {
            espera(pausas);
            vieja = cima.load(acquire);
        }
        return vieja;
    }
};
// endregion

constexpr int parejas = 100;

int main() {
    std::println("hilos  insistiendo  esperando");
    for (int hilos : {1, 2, 4, 8}) {
        std::vector<Nodo> nodos(hilos * parejas);
        alignas(64) Pila pila;
        alignas(64) PilaConEspera con_espera;
        auto insistiendo = [&](int h) {
            for (int k = 0; k < parejas; ++k) {
                Nodo* sale;
                pila.mete(&nodos[h * parejas + k]);
                pila.saca(sale);
            }
        };
        auto esperando = [&](int h) {
            for (int k = 0; k < parejas; ++k) {
                con_espera.mete(&nodos[h * parejas + k]);
                con_espera.saca();
            }
        };
        auto sumas = compara(hilos, {insistiendo, esperando});
        const double todas = hilos * parejas;
        std::println("{:>5}{:>13.0f}{:>11.0f}", hilos, sumas[0] / todas,
                     sumas[1] / todas);
    }
}
