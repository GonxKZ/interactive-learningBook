#include <cstdio>
#include <string>

#include "colectivas.h"

using Memoria = std::vector<std::vector<int>>;

/** Lo que tiene cada tarjeta antes y después de una operación. Cada columna es una tarjeta. */
void ver(const char *nombre, Memoria memoria, const std::function<void(Tarjeta<int> &, std::span<int>)> &operacion,
         bool solo_el_suyo = false) {
    const Memoria antes = memoria;
    en_todas<int>(4, {1, 1}, [&](Tarjeta<int> &t) { operacion(t, memoria[t.yo]); });
    std::printf("%-14s antes  ", nombre);
    auto fila = [&](const Memoria &m, bool recortar) {
        for (int quien = 0; quien < 4; quien++) {
            std::printf("  ");
            for (int i = 0; i < 4; i++)
                if (recortar && i != quien) std::printf("   .");
                else std::printf(" %3d", m[quien][i]);
        }
        std::printf("\n");
    };
    fila(antes, false);
    std::printf("%-14s despues", "");
    fila(memoria, solo_el_suyo);
}

int main() {
    const Memoria suyos{{1, 2, 3, 4}, {10, 20, 30, 40}, {100, 200, 300, 400}, {0, 0, 0, 5}};
    std::printf("%22s", "");
    for (int i = 0; i < 4; i++) std::printf("  %-16s", ("  tarjeta " + std::to_string(i)).c_str());
    std::printf("\n");
    ver("Broadcast", {{1, 2, 3, 4}, {0, 0, 0, 0}, {0, 0, 0, 0}, {0, 0, 0, 0}}, broadcast<int>);
    ver("ReduceScatter", suyos, reduce_scatter<int>, true);
    ver("AllGather", {{7, 0, 0, 0}, {0, 8, 0, 0}, {0, 0, 9, 0}, {0, 0, 0, 5}}, all_gather<int>);
    ver("AllReduce", suyos, allreduce_en_anillo<int>);
    ver("AlltoAll", {{0, 1, 2, 3}, {10, 11, 12, 13}, {20, 21, 22, 23}, {30, 31, 32, 33}}, all_to_all<int>);
}
