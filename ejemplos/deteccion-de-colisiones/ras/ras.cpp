#include <print>

#include "arbol.hpp"

int main() {
    const Caja caja{{0, 0, 0}, {2, 1, 2}};
    // region: ras
    // Rayos horizontales, a lo largo de x. Los del medio van justo a ras.
    for (const float y : {-0.1f, 0.0f, 0.5f, 1.0f, 1.1f}) {
        const Rayo r{{-1, y, 1}, {4, 0, 0}};
        std::println("a {:>4} de altura: {}", y,
                     toca(r, caja) ? "la toca" : "no la toca");
    }
    // endregion
}
