// Elegir si se suma, o multiplicar por cero y sumar siempre. ¿Da los mismos bits?
#include "comun.hpp"

// region: dos-maneras
template <class Fuerza>
Movil eligiendo(const std::vector<Movil>& v, int i, float empieza, Fuerza fuerza) {
    float fx = empieza, fy = empieza;
    for (int j = 0; j < std::ssize(v); ++j) {
        const float dx = v[i].x - v[j].x, dy = v[i].y - v[j].y, r2 = dx * dx + dy * dy;
        if (j != i && r2 < 1.0f) {
            fx = fx + fuerza(r2) * dx;
            fy = fy + fuerza(r2) * dy;
        }
    }
    return {v[i].id, fx, fy, 0, 0};
}

template <class Fuerza>
Movil multiplicando(const std::vector<Movil>& v, int i, float empieza, Fuerza fuerza) {
    float fx = empieza, fy = empieza;
    for (int j = 0; j < std::ssize(v); ++j) {
        const float dx = v[i].x - v[j].x, dy = v[i].y - v[j].y, r2 = dx * dx + dy * dy;
        const float cuenta = (j != i) & (r2 < 1.0f);
        fx = fx + cuenta * (fuerza(r2) * dx);
        fy = fy + cuenta * (fuerza(r2) * dy);
    }
    return {v[i].id, fx, fy, 0, 0};
}
// endregion

template <class Fuerza>
void probar(const char* nombre, int cuantas, float empieza, Fuerza fuerza) {
    const std::vector<Movil> v = partida(cuantas, 2026);
    int distintas = 0, sin_numero = 0;
    for (int i = 0; i < std::ssize(v); ++i) {
        const Movil a = eligiendo(v, i, empieza, fuerza), b = multiplicando(v, i, empieza, fuerza);
        for (const auto& [p, q] : {std::pair{a.x, b.x}, std::pair{a.y, b.y}}) {
            distintas += std::bit_cast<std::uint32_t>(p) != std::bit_cast<std::uint32_t>(q);
            sin_numero += std::isnan(q);
        }
    }
    std::printf("%s %4d distintas de %d, %d no son un número\n", nombre, distintas, 2 * cuantas, sin_numero);
}

int main() {
    // region: fuerzas
    const auto la_nuestra = [](float r2) { return RIGIDEZ * (1.0f - r2) * (1.0f - r2); };
    const auto con_division = [](float r2) { return 1.0f / r2 - 1.0f; };
    probar("la fuerza del modelo       ", 1024, 0.0f, la_nuestra);
    probar("una sola, empezando en -0  ", 1, -0.0f, la_nuestra);
    probar("una fuerza con división    ", 1024, 0.0f, con_division);
    // endregion
}
