#include <cstdio>
#include <exception>
#include <stdexcept>

// region: promesa
struct Aviso {
    ~Aviso() { std::puts("muere el aviso"); }
};

int leer_puerto() { throw std::runtime_error("no se abre"); }

int puerto() noexcept {
    Aviso aviso;
    return leer_puerto();
}
// endregion

int main() {
    std::setvbuf(stdout, nullptr, _IONBF, 0);
    // region: usar
    try {
        std::printf("%d\n", puerto());
    } catch (const std::exception& e) {
        std::printf("atrapada: %s\n", e.what());
    }
    // endregion
}
