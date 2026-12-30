#include <algorithm>
#include <array>
#include <cmath>
#include <numbers>
#include <print>
#include <utility>
#include <vector>

// region: cola
struct Peticion {
    int sonido;
    int volumen;
};

class Audio {
public:
    void pon(int sonido, int volumen) {
        if (junta_)
            for (Peticion& p : pendientes_)
                if (p.sonido == sonido) {
                    p.volumen = std::max(p.volumen, volumen);
                    return;
                }
        pendientes_.push_back({sonido, volumen});
    }
    // Se llama una vez por fotograma, cuando al audio le viene bien.
    std::vector<Peticion> actualiza() { return std::exchange(pendientes_, {}); }

    explicit Audio(bool junta) : junta_{junta} {}

private:
    std::vector<Peticion> pendientes_;
    bool junta_;
};
// endregion

constexpr int CANALES = 16;

void una_andanada(const char* como, bool junta) {
    Audio audio{junta};
    // Doscientos disparos en el mismo fotograma, de cuatro armas distintas.
    // Y detrás, el aviso de que la grúa se cae.
    for (int i = 0; i < 200; ++i) audio.pon(i % 4, 40 + i % 60);
    audio.pon(9, 100);
    const auto todas = audio.actualiza();
    const auto suenan = std::min<std::size_t>(todas.size(), CANALES);
    const bool aviso = std::any_of(todas.begin(), todas.begin() + suenan,
                                   [](Peticion p) { return p.sonido == 9; });
    std::println("{:<14}{:>10}{:>8}{:>10}", como, todas.size(), suenan,
                 aviso ? "sí" : "no");
}

// region: suma
// Lo más alto que llega la suma de varios sonidos iguales a la vez.
double pico(int cuantos) {
    double mayor = 0;
    for (int n = 0; n < 480; ++n) {
        const double onda = std::sin(2 * std::numbers::pi * 100 * n / 48'000);
        mayor = std::max(mayor, cuantos * onda);
    }
    return mayor;
}
// endregion

int main() {
    std::println("{:<14}{:>10}{:>8}{:>10}", "", "peticiones", "suenan", "aviso");
    una_andanada("sin juntar", false);
    una_andanada("juntando", true);
    std::println("");
    for (const int n : {1, 2, 4, 16})
        std::println("{:>2} iguales a la vez: {:>4.0f} veces de alto, {:.0f} dB más",
                     n, pico(n), 20 * std::log10(pico(n) / pico(1)));
}
