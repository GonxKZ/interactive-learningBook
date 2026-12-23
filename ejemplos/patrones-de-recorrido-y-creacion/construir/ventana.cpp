#include <print>
#include <string>

// region: suelta
struct Ventana {
    std::string titulo = "sin título";
    int ancho = 800, alto = 600;
    bool completa = false;
    int suavizado = 0;
    bool sincronizada = true;
};

Ventana abre(std::string titulo, int ancho, int alto, bool completa,
             int suavizado, bool sincronizada) {
    return {std::move(titulo), ancho, alto, completa, suavizado, sincronizada};
}
// endregion

void escribe(const char* como, const Ventana& v) {
    std::println("{:<14}«{}», {} x {}, completa {}, suavizado {}, "
                 "sincronizada {}", como, v.titulo, v.ancho, v.alto,
                 v.completa, v.suavizado, v.sincronizada);
}

int main() {
    // region: seguidos
    const Ventana una = abre("Mazmorra", 1920, 1080, 4, false, true);
    // endregion
    // region: por-nombre
    const Ventana otra{.titulo = "Mazmorra", .ancho = 1920, .alto = 1080,
                       .suavizado = 4};
    // endregion
    escribe("seguidos", una);
    escribe("por su nombre", otra);
}
