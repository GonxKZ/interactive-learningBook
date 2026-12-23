#include <utility>

#include "testigo.hpp"

// region: usar
void mirar(Testigo) { std::println("    (dentro de mirar)"); }

Testigo crear() { return Testigo{}; }

int main() {
    std::println("Testigo a;");
    Testigo a;
    std::println("Testigo b = a;");
    Testigo b = a;
    std::println("b = a;");
    b = a;
    std::println("mirar(a);");
    mirar(a);
    std::println("Testigo c = crear();");
    Testigo c = crear();
    std::println("c = crear();");
    c = crear();
    std::println("Testigo d = std::move(a);");
    Testigo d = std::move(a);
    std::println("se acaba main");
}
// endregion
