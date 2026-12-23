#include <print>

using Accion = int (*)(int vida, int puntos) noexcept;

int curar(int vida, int puntos) noexcept { return vida + puntos; }
int herir(int vida, int puntos) noexcept { return vida - puntos; }

int main() {
    Accion acciones[] = {curar, herir};
    std::println("{}", acciones[1](10, 3));
}
