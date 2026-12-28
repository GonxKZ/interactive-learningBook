#include <cstdio>

// region: clase
struct Fallo {
    Fallo() { std::puts("  se construye"); }
    Fallo(const Fallo&) { std::puts("  se copia"); }
    ~Fallo() { std::puts("  se destruye"); }
};
// endregion

int main() {
    // region: tres
    std::puts("throw Fallo{} y catch por referencia");
    try {
        throw Fallo{};
    } catch (const Fallo&) {
        std::puts("  aquí");
    }

    std::puts("una variable y catch por referencia");
    try {
        Fallo suyo;
        throw suyo;
    } catch (const Fallo&) {
        std::puts("  aquí");
    }

    std::puts("throw Fallo{} y catch por valor");
    try {
        throw Fallo{};
    } catch (Fallo) {
        std::puts("  aquí");
    }
    // endregion
}
