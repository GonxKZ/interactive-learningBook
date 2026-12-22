// Las partículas del libro, cada una con su clase: chispas, humo, metralla y brasas. Todas se
// empujan igual que en ../modelo/particulas.c y se diferencian en los cuatro números con que se
// mueven. Una caja con una sola clase, la chispa, escribe los mismos bytes que el modelo.
//
// Compilar: g++ -std=c++23 -O2 -Wall -Wextra -ffp-contract=off particulas.cpp -o particulas
// Usar:     ./particulas CUANTAS PASOS SEMILLA CLASES [sueltas]
//           CLASES, de 1 a 4. Con «sueltas», las partículas se atraviesan.

#include <algorithm>
#include <array>
#include <bit>
#include <charconv>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <limits>
#include <optional>
#include <string_view>
#include <vector>

constexpr float DENSIDAD = 4.0f, RIGIDEZ = 64.0f, DT = 1.0f / 128.0f;

// region: clases
enum class Clase : std::uint8_t { chispa, humo, metralla, brasa };

struct Regla {
    float gravedad;       // hacia abajo; con un valor negativo, sube
    float arrastre;       // por cuánto se multiplica la velocidad en cada paso
    float restitucion;    // qué parte de la velocidad conserva al dar en una pared
    float escala_fuerza;  // por cuánto se multiplica lo que la empujan sus vecinas
};

// Los denominadores son potencias de dos: un float guarda estos números sin redondear.
constexpr std::array REGLAS{
    Regla{1.0f, 1.0f, 1.0f, 1.0f},                // chispa: la partícula del modelo
    Regla{-0.5f, 127.0f / 128.0f, 0.5f, 1.0f},    // humo
    Regla{4.0f, 1.0f, 0.75f, 0.25f},              // metralla
    Regla{0.25f, 255.0f / 256.0f, 0.875f, 0.5f},  // brasa
};
// endregion

struct Particula {
    std::uint32_t id;
    float x, y, vx, vy;
    Clase clase;
};

struct Fuerza {
    float x = 0.0f, y = 0.0f;
};

static std::uint32_t mulberry32(std::uint32_t& estado) {
    std::uint32_t z = (estado += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}

static float uniforme(std::uint32_t& estado) {
    return static_cast<float>(mulberry32(estado) >> 8) / 16777216.0f;
}

class Caja {
public:
    Caja(std::size_t cuantas, std::uint32_t semilla, std::uint32_t clases)
        : lado_{std::sqrt(static_cast<float>(cuantas) / DENSIDAD)},
          n_{std::max(1, static_cast<int>(lado_))},
          p_(cuantas), otra_(cuantas), fuerza_(cuantas),
          inicio_(static_cast<std::size_t>(n_) * static_cast<std::size_t>(n_) + 1) {
        std::uint32_t estado = semilla, id = 0;
        for (Particula& p : p_) {
            p.id = id;
            p.x = uniforme(estado) * lado_;
            p.y = uniforme(estado) * lado_;
            p.vx = uniforme(estado) - 0.5f;
            p.vy = uniforme(estado) - 0.5f;
            p.clase = static_cast<Clase>(id % clases);
            ++id;
        }
    }

    void avanzar(bool con_fuerzas) {
        if (con_fuerzas) {
            ordenar_por_celdas();
            calcular_fuerzas();
        }
        for (std::size_t i = 0; i < p_.size(); ++i) mover(p_[i], fuerza_[i]);
    }

    void volcar() const {
        std::vector<Particula> por_id = p_;
        std::ranges::sort(por_id, {}, &Particula::id);
        for (const Particula& p : por_id)
            std::printf("%u %08x %08x %08x %08x\n", p.id, std::bit_cast<std::uint32_t>(p.x),
                        std::bit_cast<std::uint32_t>(p.y), std::bit_cast<std::uint32_t>(p.vx),
                        std::bit_cast<std::uint32_t>(p.vy));
    }

private:
    float lado_;
    int n_;  // celdas por lado
    std::vector<Particula> p_, otra_;
    std::vector<Fuerza> fuerza_;
    std::vector<std::size_t> inicio_;

    std::size_t celda(int cx, int cy) const { return static_cast<std::size_t>(cy * n_ + cx); }

    std::size_t celda_de(const Particula& p) const {
        return celda(std::clamp(static_cast<int>(p.x), 0, n_ - 1),
                     std::clamp(static_cast<int>(p.y), 0, n_ - 1));
    }

    void ordenar_por_celdas() {
        std::ranges::fill(inicio_, 0);
        for (const Particula& p : p_) ++inicio_[celda_de(p) + 1];
        for (std::size_t c = 1; c < inicio_.size(); ++c) inicio_[c] += inicio_[c - 1];
        std::vector<std::size_t> libre = inicio_;
        for (const Particula& p : p_) otra_[libre[celda_de(p)]++] = p;
        std::swap(p_, otra_);
    }

    void calcular_fuerzas() {
        for (int cy = 0; cy < n_; ++cy)
            for (int cx = 0; cx < n_; ++cx)
                for (std::size_t i = inicio_[celda(cx, cy)]; i < inicio_[celda(cx, cy) + 1]; ++i)
                    fuerza_[i] = fuerza_sobre(i, cx, cy);
    }

    Fuerza fuerza_sobre(std::size_t i, int cx, int cy) const {
        Fuerza suma;
        for (int vy = std::max(0, cy - 1); vy <= std::min(n_ - 1, cy + 1); ++vy)
            for (int vx = std::max(0, cx - 1); vx <= std::min(n_ - 1, cx + 1); ++vx)
                for (std::size_t j = inicio_[celda(vx, vy)]; j < inicio_[celda(vx, vy) + 1]; ++j) {
                    if (j == i) continue;
                    float dx = p_[i].x - p_[j].x, dy = p_[i].y - p_[j].y;
                    float r2 = dx * dx + dy * dy;
                    if (r2 >= 1.0f) continue;
                    float w = 1.0f - r2;
                    float f = RIGIDEZ * w * w;
                    suma.x = suma.x + f * dx;
                    suma.y = suma.y + f * dy;
                }
        return suma;
    }

    // region: mover
    void mover(Particula& p, Fuerza fuerza) const {
        const Regla& regla = REGLAS[static_cast<std::size_t>(p.clase)];
        mover_eje(p.x, p.vx, fuerza.x * regla.escala_fuerza, regla);
        mover_eje(p.y, p.vy, fuerza.y * regla.escala_fuerza - regla.gravedad, regla);
    }

    void mover_eje(float& x, float& v, float aceleracion, const Regla& regla) const {
        v = (v + aceleracion * DT) * regla.arrastre;
        x = x + v * DT;
        bool rebota = x < 0.0f || x > lado_;
        if (x < 0.0f) {
            x = -x;
            v = -v;
        }
        if (x > lado_) {
            x = (lado_ + lado_) - x;
            v = -v;
        }
        if (rebota) v = v * regla.restitucion;
    }
    // endregion
};

static std::optional<std::uint32_t> leer(std::string_view texto, std::uint32_t minimo, std::uint32_t maximo) {
    std::uint32_t valor = 0;
    auto [fin, error] = std::from_chars(texto.data(), texto.data() + texto.size(), valor);
    if (error != std::errc{} || fin != texto.data() + texto.size() || valor < minimo || valor > maximo)
        return std::nullopt;
    return valor;
}

int main(int argc, char** argv) {
    std::array<std::optional<std::uint32_t>, 4> n{};
    if (argc >= 5) {
        n = {leer(argv[1], 1, 1u << 24), leer(argv[2], 0, 1'000'000'000),
             leer(argv[3], 0, std::numeric_limits<std::uint32_t>::max()), leer(argv[4], 1, REGLAS.size())};
    }
    bool sueltas = argc == 6 && std::string_view{argv[5]} == "sueltas";
    if (argc > (sueltas ? 6 : 5) || !std::ranges::all_of(n, [](auto v) { return v.has_value(); })) {
        std::fprintf(stderr, "uso: %s CUANTAS PASOS SEMILLA CLASES [sueltas]\n", argv[0]);
        return 2;
    }
    Caja caja{*n[0], *n[2], *n[3]};
    for (std::uint32_t k = 0; k < *n[1]; ++k) caja.avanzar(!sueltas);
    caja.volcar();
}
