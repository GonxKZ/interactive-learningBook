#include <print>
#include "cerrojo.h"
#include "cola.h"
#include "reloj.h"

constexpr int parejas = 100;

int main() {
    std::println("       ------- pila -------    ------- cola -------");
    std::println("hilos  sin cerrojo  con uno    sin cerrojo  con uno");
    for (int hilos : {1, 2, 4, 8}) {
        std::vector<Nodo> suyos(hilos * parejas);
        alignas(64) Pila pila;
        alignas(64) PilaConCerrojo pila_con;
        alignas(64) Cola cola;
        alignas(64) ColaConCerrojo<nodos> cola_con;
        // region: maneras
        // Cien veces: meter algo y sacar lo que haya.
        auto en_pila = [&](int h) {
            for (int k = 0; k < parejas; ++k) {
                Nodo* sale;
                pila.mete(&suyos[h * parejas + k]);
                pila.saca(sale);
            }
        };
        auto en_pila_con = [&](int h) {
            for (int k = 0; k < parejas; ++k) {
                pila_con.mete(&suyos[h * parejas + k]);
                pila_con.saca();
            }
        };
        auto en_cola = [&](auto& c) {
            return [&](int h) {
                for (int k = 0; k < parejas; ++k) {
                    c.mete(h);
                    c.saca();
                }
            };
        };
        // endregion
        auto sumas = compara(hilos, {en_pila, en_pila_con, en_cola(cola),
                                     en_cola(cola_con)});
        for (double& s : sumas) s /= hilos * parejas;
        std::println("{:>5}{:>13.0f}{:>9.0f}{:>15.0f}{:>9.0f}", hilos,
                     sumas[0], sumas[1], sumas[2], sumas[3]);
    }
}
