#include <print>
#include "cerrojo.h"
#include "cola.h"
#include "reloj.h"

constexpr int parejas = 100;

// Lo que haría un programa entre usar la cola y volver a usarla.
[[gnu::noinline]] void otra_cosa(int sumas) {
    long x = 1;
    for (int k = 0; k < sumas / 20; ++k)
        asm volatile(".rept 20\n\tadd $1, %0\n\t.endr" : "+r"(x));
}

// Lo que cuesta cada pareja en las tres colas. Se resta lo que tarda un
// hilo en hacer la otra cosa, como en el artículo.
std::vector<double> por_pareja(int hilos, int sumas) {
    alignas(64) Cola cola;
    alignas(64) ColaDeNodosConCerrojo<nodos> con_nodos;
    alignas(64) ColaConCerrojo<nodos> con_array;
    auto en = [&](auto& c) {
        return [&](int h) {
            for (int k = 0; k < parejas; ++k) {
                c.mete(h);
                otra_cosa(sumas);
                c.saca();
                otra_cosa(sumas);
            }
        };
    };
    auto nada = [&](int) {
        for (int k = 0; k < 2 * parejas; ++k) otra_cosa(sumas);
    };
    auto tardan =
        compara(hilos, {en(cola), en(con_nodos), en(con_array), nada});
    const double otra = tardan.back();
    tardan.pop_back();
    for (double& t : tardan) t = (t - otra) / (hilos * parejas);
    return tardan;
}

// Las veces seguidas que coge el cerrojo el mismo hilo, de media.
double seguidas(int hilos, int sumas) {
    alignas(64) Cerrojo cerrojo;
    alignas(64) int ultimo = -1;
    long veces = 0, cambios = 0;
    compara(hilos, {[&](int h) {
                for (int k = 0; k < 2 * parejas; ++k) {
                    cerrojo.lock();
                    ++veces;
                    if (std::exchange(ultimo, h) != h) ++cambios;
                    cerrojo.unlock();
                    otra_cosa(sumas);
                }
            }});
    return static_cast<double>(veces) / cambios;
}

int main() {
    std::println("           nada en medio            600 sumas en medio");
    std::println("hilos    sin   nodos   array       sin   nodos   array");
    for (int hilos : {1, 2, 4, 8}) {
        std::print("{:>5}", hilos);
        for (int sumas : {0, 600}) {
            auto t = por_pareja(hilos, sumas);
            std::print("{:>7.0f}{:>8.0f}{:>8.0f}{}", t[0], t[1], t[2],
                       sumas == 0 ? "   " : "\n");
        }
    }
    std::println("\nveces seguidas que lo coge el mismo, con cuatro hilos");
    std::println("{:>20.1f}{:>26.1f}", seguidas(4, 0), seguidas(4, 600));
}
