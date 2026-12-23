#include <bit>
#include <cstdint>
#include <cstdlib>
#include <print>
#include <string_view>

// region: juntas
struct alignas(64) Particula {
    float x, y, vx, vy;                       // para moverla
    float color[4], edad, masa, radio, giro;  // para pintarla
    std::uint32_t id, textura, grupo, sonido;
};
// endregion

// region: otras
// Lo de moverla. Lo demás va en otro array, con el mismo índice.
struct Caliente {
    float x, y, vx, vy;
};

// Un array por campo.
struct Columnas {
    float *x, *y, *vx, *vy;
};
// endregion

constexpr float DT = 1.0f / 128;

// region: mover
template <class T> [[gnu::noinline]] void mueve(T *p, std::size_t n) {
    for (std::size_t i = 0; i < n; i += 1) {
        p[i].x += p[i].vx * DT;
        p[i].y += p[i].vy * DT;
    }
}
// endregion

// region: columnas
[[gnu::noinline]] void mueve(Columnas &p, std::size_t n) {
    for (std::size_t i = 0; i < n; i += 1) p.x[i] += p.vx[i] * DT;
    for (std::size_t i = 0; i < n; i += 1) p.y[i] += p.vy[i] * DT;
}
// endregion

template <class T> T *pide(std::size_t cuantos) {
    return static_cast<T *>(std::aligned_alloc(64, cuantos * sizeof(T)));
}

float al_azar() { // entre 0 y 1, y siempre los mismos
    static std::uint32_t estado = 2026;
    estado = estado * 1'664'525u + 1'013'904'223u;
    return static_cast<float>(estado >> 8) / (1 << 24);
}

// Resume los bits de todas las posiciones en un número.
struct Resumen {
    std::uint64_t valor = 14'695'981'039'346'656'037u;
    void mete(float f) {
        valor ^= std::bit_cast<std::uint32_t>(f);
        valor *= 1'099'511'628'211u;
    }
};

int main(int, char **palabra) {
    std::string_view cual = palabra[1];
    std::size_t n = std::strtoul(palabra[2], nullptr, 10);
    int pasos = std::atoi(palabra[3]);
    Resumen resumen;

    if (cual == "columnas") {
        Columnas p{pide<float>(n), pide<float>(n), pide<float>(n),
                   pide<float>(n)};
        for (std::size_t i = 0; i < n; i += 1) {
            p.x[i] = al_azar(), p.y[i] = al_azar();
            p.vx[i] = al_azar(), p.vy[i] = al_azar();
        }
        for (int paso = 0; paso < pasos; paso += 1) mueve(p, n);
        for (std::size_t i = 0; i < n; i += 1)
            resumen.mete(p.x[i]), resumen.mete(p.y[i]);
    } else {
        auto haz = [&]<class T>(T *p) {
            for (std::size_t i = 0; i < n; i += 1) {
                p[i] = {};
                p[i].x = al_azar(), p[i].y = al_azar();
                p[i].vx = al_azar(), p[i].vy = al_azar();
            }
            for (int paso = 0; paso < pasos; paso += 1) mueve(p, n);
            for (std::size_t i = 0; i < n; i += 1)
                resumen.mete(p[i].x), resumen.mete(p[i].y);
        };
        if (cual == "juntas") haz(pide<Particula>(n));
        else haz(pide<Caliente>(n));
    }
    std::println("{:9} {:016x}", cual, resumen.valor);
}
