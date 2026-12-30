#pragma once
#include <bit>
#include <cstddef>
#include <cstdint>
#include <emmintrin.h>
#include <vector>

using u64 = std::uint64_t;

inline u64 mezclar(u64 k) {
    k *= 0xb7d3'5a1e'9c46'f02bu;
    return k ^ k >> 32;
}

// region: trozos
constexpr u64 h1(u64 hash) { return hash >> 7; }
constexpr std::int8_t h2(u64 hash) { return static_cast<std::int8_t>(hash & 127); }
// endregion

// region: estados
constexpr std::int8_t vacia = -128;  // 1000 0000
constexpr std::int8_t borrada = -2;  // 1111 1110
// Una casilla con clave guarda su H2, de 0000 0000 a 0111 1111.
// endregion

// region: grupo
// Dieciséis bytes de control. Cada función da un bit por casilla.
struct Grupo {
    __m128i bytes;

    explicit Grupo(const std::int8_t* control)
        : bytes(_mm_load_si128(reinterpret_cast<const __m128i*>(control))) {}

    unsigned iguales_a(std::int8_t b) const {
        return static_cast<unsigned>(_mm_movemask_epi8(_mm_cmpeq_epi8(_mm_set1_epi8(b), bytes)));
    }
    unsigned sin_clave() const { return static_cast<unsigned>(_mm_movemask_epi8(bytes)); }
};
// endregion

struct alignas(16) Dieciseis {
    std::int8_t bytes[16];
};

inline Dieciseis todas_vacias() {
    Dieciseis d;
    for (std::int8_t& b : d.bytes) b = vacia;
    return d;
}

struct Par {
    u64 clave;
    u64 valor;
};

template <u64 (*Hash)(u64) = mezclar>
struct Suiza {
    std::vector<Dieciseis> control;
    std::vector<Par> casilla;
    std::size_t claves = 0;
    std::size_t lapidas = 0;

    explicit Suiza(std::size_t casillas)
        : control(casillas / 16, todas_vacias()), casilla(casillas) {}

    std::int8_t& byte(std::size_t i) { return control[i / 16].bytes[i % 16]; }
    Grupo grupo(std::size_t g) const { return Grupo(control[g].bytes); }
    std::size_t mascara() const { return control.size() - 1; }

    // region: buscar
    const Par* buscar(u64 k) const {
        const u64 hash = Hash(k);
        std::size_t g = h1(hash) & mascara();
        for (std::size_t salto = 1;; ++salto) {
            for (unsigned m = grupo(g).iguales_a(h2(hash)); m != 0; m &= m - 1) {
                const Par& par = casilla[16 * g + static_cast<unsigned>(std::countr_zero(m))];
                if (par.clave == k) return &par;
            }
            if (grupo(g).iguales_a(vacia) != 0) return nullptr;
            g = (g + salto) & mascara();
        }
    }
    // endregion

    // region: poner
    // La clave no estaba. Se queda la primera casilla sin clave de su camino.
    void colocar(Par par) {
        const u64 hash = Hash(par.clave);
        std::size_t g = h1(hash) & mascara();
        for (std::size_t salto = 1; grupo(g).sin_clave() == 0; ++salto) g = (g + salto) & mascara();
        const std::size_t i = 16 * g + static_cast<unsigned>(std::countr_zero(grupo(g).sin_clave()));
        lapidas -= byte(i) == borrada;
        byte(i) = h2(hash);
        casilla[i] = par;
        ++claves;
    }

    bool llena() const { return 8 * (claves + lapidas + 1) > 7 * casilla.size(); }

    void poner(Par par) {
        if (llena()) rehacer(2 * casilla.size());
        colocar(par);
    }
    // endregion

    void rehacer(std::size_t casillas) {
        Suiza otra(casillas);
        for (std::size_t i = 0; i < casilla.size(); ++i)
            if (byte(i) >= 0) otra.colocar(casilla[i]);
        *this = std::move(otra);
    }

    // region: quitar
    void quitar(u64 k) {
        const auto i = static_cast<std::size_t>(buscar(k) - casilla.data());
        // Si en el grupo queda alguna vacía, nunca ha estado lleno y ninguna clave pasó de largo.
        const bool nadie_paso = grupo(i / 16).iguales_a(vacia) != 0;
        byte(i) = nadie_paso ? vacia : borrada;
        lapidas += !nadie_paso;
        --claves;
    }
    // endregion

    // Lo que mira una búsqueda, contado aparte para no estorbar a `buscar`.
    struct Cuenta {
        long grupos = 0;
        long claves = 0;
    };

    void contar(u64 k, Cuenta& c) const {
        const u64 hash = Hash(k);
        std::size_t g = h1(hash) & mascara();
        for (std::size_t salto = 1;; ++salto) {
            ++c.grupos;
            for (unsigned m = grupo(g).iguales_a(h2(hash)); m != 0; m &= m - 1) {
                ++c.claves;
                if (casilla[16 * g + static_cast<unsigned>(std::countr_zero(m))].clave == k) return;
            }
            if (grupo(g).iguales_a(vacia) != 0) return;
            g = (g + salto) & mascara();
        }
    }
};
