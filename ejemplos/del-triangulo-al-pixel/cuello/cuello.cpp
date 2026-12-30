// Un fotograma de mentira, con precios inventados, para buscar qué etapa
// lo frena sin mirarlas por dentro.
#include <algorithm>
#include <print>
#include <string_view>

// region: escena
struct Escena {
    double llamadas = 2'000;
    double vertices = 1'500'000, bytes_por_vertice = 32;
    double pasos_por_vertice = 40;
    double pixeles = 1920 * 1080, capas = 2.5;
    double pasos_por_fragmento = 220, bytes_por_pixel = 8;
};
// endregion

// region: tarda
// Milisegundos de la etapa más lenta. Las demás trabajan a la vez.
double tarda(const Escena& e) {
    const double fragmentos = e.pixeles * e.capas;
    return std::max({
        e.llamadas * 5e-3,                         // la CPU
        e.vertices * e.bytes_por_vertice / 12e6,   // leer vértices
        e.vertices * e.pasos_por_vertice / 60e6,   // y moverlos
        fragmentos * e.pasos_por_fragmento / 60e6, // colorear
        fragmentos * e.bytes_por_pixel / 12e6,     // escribir
    });
}
// endregion

template <typename Cambio>
void prueba(std::string_view que, Escena e, Cambio cambio) {
    const double antes = tarda(e);
    cambio(e);
    std::println("  {:<38}{:5.1f} ms{}", que, tarda(e), tarda(e) < antes - 0.05 ? "  <" : "");
}

void probar(const Escena& e) {
    std::println("el fotograma tarda {:.1f} ms", tarda(e));
    // region: pruebas
    prueba("color de 16 bits en vez de 32", e,
           [](Escena& x) { x.bytes_por_pixel /= 2; });
    prueba("la mitad de píxeles", e, [](Escena& x) { x.pixeles /= 2; });
    prueba("la mitad de pasos por fragmento", e,
           [](Escena& x) { x.pasos_por_fragmento /= 2; });
    prueba("la mitad de pasos por vértice", e,
           [](Escena& x) { x.pasos_por_vertice /= 2; });
    prueba("vértices de 16 bytes", e,
           [](Escena& x) { x.bytes_por_vertice /= 2; });
    prueba("la mitad de triángulos", e, [](Escena& x) { x.vertices /= 2; });
    prueba("la mitad de llamadas", e, [](Escena& x) { x.llamadas /= 2; });
    // endregion
}

int main() {
    Escena e;
    probar(e);
    std::println("\nse deja el sombreador de fragmentos en 100 pasos");
    e.pasos_por_fragmento = 100;
    probar(e);
}
