#include <array>
#include <print>
#include <string>

#include "arbol.hpp"

// region: plaza
// Una plaza vista desde arriba. Todo mide un metro de alto.
struct Cosa {
    const char* nombre;
    float x, z, ancho, fondo;
};

constexpr std::array<Cosa, 11> plaza{{
    {"fuente", 9, 6, 4, 4},
    {"banco 1", 5, 7, 1, 2},
    {"banco 2", 15, 7, 1, 2},
    {"farola 1", 3, 3, 1, 1},
    {"farola 2", 18, 3, 1, 1},
    {"farola 3", 3, 12, 1, 1},
    {"farola 4", 18, 12, 1, 1},
    {"quiosco", 0, 14, 3, 3},
    {"papelera", 5, 14, 1, 1},
    {"coche 1", 15, 16, 4, 2},
    {"coche 2", 9, 16, 4, 2},
}};
// endregion

int main() {
    Arbol a;
    for (std::size_t i = 0; i < plaza.size(); ++i) {
        const Cosa& c = plaza[i];
        a.insertar(static_cast<int>(i),
                   {{c.x, 0, c.z}, {c.x + c.ancho, 1, c.z + c.fondo}}, true);
    }
    a.recorrer([&](const Nodo& n, int nivel) {
        const auto cual = &n - a.nodos.data();
        const std::string sangria(static_cast<std::size_t>(2 * nivel), ' ');
        if (n.esHoja)
            std::println("{}nodo {}: {}", sangria, cual,
                         plaza[static_cast<std::size_t>(n.objeto)].nombre);
        else
            std::println("{}nodo {}: hijos {} y {}, {} m2", sangria, cual, n.hijo1,
                         n.hijo2, area(n.caja));
    });
    std::println("coste: {} m2", a.coste());

    const Rayo r{{1, 0.5f, 1}, {19, 0, 10}};
    int miradas = 0;
    std::vector<int> pila{a.raiz};
    while (!pila.empty()) {
        const int i = pila.back();
        const Nodo& n = a.en(i);
        pila.pop_back();
        ++miradas;
        const bool si = toca(r, n.caja);
        std::println("  mira {}: {}", i, !si ? "no la toca"
                                        : n.esHoja
                                            ? plaza[static_cast<std::size_t>(n.objeto)].nombre
                                            : "la toca, y apila sus hijos");
        if (!si || n.esHoja) continue;
        pila.push_back(n.hijo1);
        pila.push_back(n.hijo2);
    }
    std::println("cajas miradas: {} de {}", miradas, a.nodos.size());
}
