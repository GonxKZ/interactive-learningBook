#include <algorithm>
#include <print>
#include <string>
#include <string_view>
#include <vector>

#include "raster.hpp"
#include "triangulo.hpp"

constexpr int LADO = 16;

void ensena(std::string_view donde, Punto p, bool con_w = false) {
    std::print("  {:<9}{:6.2f} {:6.2f} {:6.2f}", donde, p.x, p.y, p.z);
    std::println("{}", con_w ? std::format("   w = {:.2f}", p.w) : "");
}

// region: a-la-pantalla
Esquina a_la_pantalla(Punto recorte) {
    const float w = recorte.w;
    const Punto ndc{recorte.x / w, recorte.y / w, recorte.z / w, 1};
    ensena("dividido", ndc);
    const float columna = (ndc.x + 1) / 2 * LADO;
    const float fila = (ndc.y + 1) / 2 * LADO;
    ensena("pantalla", {columna, fila, (ndc.z + 1) / 2, 1});
    return {std::llround(columna * 256), std::llround(fila * 256),
            (ndc.z + 1) / 2, w};
}
// endregion

int main() {
    std::array<Esquina, 3> esquinas{};
    for (std::size_t i = 0; i < 3; ++i) {
        const Vertice& v = triangulo[i];
        std::println("vértice {}", i);
        // region: vertices
        const Punto propio{v.x, v.y, v.z, 1};
        const Punto mundo = por(modelo(), propio);
        const Punto camara = por(vista(), mundo);
        const Punto recorte = por(proyeccion(), camara);
        // endregion
        ensena("propio", propio);
        ensena("mundo", mundo);
        ensena("cámara", camara);
        ensena("recorte", recorte, true);
        esquinas[i] = a_la_pantalla(recorte);
    }
    std::vector<std::string> pantalla(LADO, std::string(2 * LADO, '.'));
    int cuantos = 0;
    rellenar(esquinas, LADO, LADO, [&](const Trozo& t) {
        // region: mezclar
        std::array<double, 3> color{};
        for (std::size_t i = 0; i < 3; ++i)  // el peso de verdad, con la w
            color[i] = t.peso[i] / esquinas[i].w;
        const double suma = color[0] + color[1] + color[2];
        for (double& parte : color) parte /= suma;
        // endregion
        const auto manda = std::ranges::max_element(color) - color.begin();
        const char letra = "RVA"[manda];
        pantalla[LADO - 1 - t.fila][2 * t.columna] = letra;
        pantalla[LADO - 1 - t.fila][2 * t.columna + 1] = letra;
        ++cuantos;
    });
    for (const std::string& fila : pantalla) std::println("{}", fila);
    std::println("{} píxeles", cuantos);
}
