#include <algorithm>
#include <cstdio>
#include <string_view>

#include "dos-lados.hpp"

constexpr std::uint32_t LADO = 2048;

/** Cuántas de las cerradas están en el rectángulo que tiene los dos extremos en esquinas opuestas. */
std::size_t dentro(const Ciudad& ciudad, const Viaje& viaje, Esquina a, Esquina b) {
    const auto [arriba, debajo] = std::minmax({a / ciudad.columnas, b / ciudad.columnas});
    const auto [izquierda, derecha] = std::minmax({a % ciudad.columnas, b % ciudad.columnas});
    std::size_t cuantas = 0;
    for (Esquina f = arriba; f <= debajo; ++f)
        for (Esquina c = izquierda; c <= derecha; ++c) cuantas += viaje.cerrada[f * ciudad.columnas + c] ? 1 : 0;
    return cuantas;
}

/** Esquinas cerradas de media en veinte viajes, y si todos han dado lo mismo. */
void viajes(std::uint32_t menos, std::uint32_t mas) {
    const Ciudad ciudad(LADO, LADO, menos, mas, 19);
    std::mt19937 azar(7);
    constexpr int VIAJES = 20;
    double parando = 0, dos = 0, guiada = 0, entre = 0;
    int distintos = 0, malos = 0;
    for (int i = 0; i < VIAJES; ++i) {
        const Esquina a = azar() % (LADO * LADO), b = azar() % (LADO * LADO);
        const Viaje dijkstra = buscar(ciudad, a, b, [](Esquina) { return 0u; });
        const Viaje estrella = buscar(ciudad, a, b, [&](Esquina v) { return menos * ciudad.manzanas(v, b); });
        const Encuentro e = desde_los_dos(ciudad, a, b);
        parando += dijkstra.cerradas, guiada += estrella.cerradas, dos += e.cerradas;
        distintos += dijkstra.segundos != estrella.segundos || dijkstra.segundos != e.segundos;
        entre += dentro(ciudad, estrella, a, b);
        malos += e.por_el_primero != e.segundos;
    }
    const auto linea = [&](const char* nombre, double suma) {
        std::printf("%-24s %9.0f  %5.1f %%\n", nombre, suma / VIAJES, 100 * suma / VIAJES / ciudad.esquinas());
    };
    std::printf("calles de %u a %u segundos      cerradas  de la ciudad\n", menos, mas);
    linea("parando al llegar", parando);
    linea("desde los dos extremos", dos);
    linea("A*", guiada);
    std::printf("de las que cierra A*, en el rectángulo que va de un extremo al otro: %.1f %%\n", 100 * entre / guiada);
    std::printf("viajes en los que no coinciden: %d\n", distintos);
    std::printf("viajes en los que el primer encuentro no está en el mejor camino: %d\n", malos);
}

/** Qué pasa si se exagera lo que falta. */
void exagerar() {
    const Ciudad ciudad(LADO, LADO, 10, 20, 19);
    const Esquina a = LADO * 512 + 512, b = LADO * 1536 + 1536;
    std::uint32_t bueno = 0;
    std::puts("por calle      cerradas  segundos  de más");
    for (const std::uint32_t porcalle : {0u, 5u, 10u, 12u, 14u, 16u, 20u}) {
        const Viaje v = buscar(ciudad, a, b, [&](Esquina x) { return porcalle * ciudad.manzanas(x, b); });
        if (porcalle == 0) bueno = v.segundos;
        std::printf("%9u  %12zu  %8u  %5.1f %%\n", porcalle, v.cerradas, v.segundos, 100.0 * (v.segundos - bueno) / bueno);
    }
}

int main(int cuantos, char** argumentos) {
    const std::string_view que = cuantos > 1 ? argumentos[1] : "";
    if (que == "viajes") viajes(10, 20);
    if (que == "parecidas") viajes(10, 11);
    if (que == "exagerar") exagerar();
}
