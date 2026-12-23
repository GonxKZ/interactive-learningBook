#include <cstdio>
#include <memory>

// region: tipo
struct Cerrar {
    void operator()(FILE* f) const noexcept {
        std::puts("se cierra");
        std::fclose(f);
    }
};
using Archivo = std::unique_ptr<FILE, Cerrar>;
// endregion

// region: usar
bool guardar(const char* ruta, int nivel) {
    Archivo f{std::fopen(ruta, "w")};
    if (!f) return false;
    if (std::fprintf(f.get(), "nivel %d\n", nivel) < 0) return false;
    return true;
}
// endregion

int main() {
    // region: probar
    std::printf("partida.txt: %s\n", guardar("partida.txt", 7) ? "bien" : "mal");
    std::printf("no/existe/partida.txt: %s\n", guardar("no/existe/partida.txt", 7) ? "bien" : "mal");
    // endregion
}
