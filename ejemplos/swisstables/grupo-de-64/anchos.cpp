#include <bit>
#include <cstdint>
#include <cstdio>
#include <immintrin.h>
#include <random>
#include <vector>

using u64 = std::uint64_t;

u64 mezclar(u64 k) {
    k *= 0xb7d3'5a1e'9c46'f02bu;
    return k ^ k >> 32;
}

constexpr std::int8_t vacia = -128;

// region: grupos
struct De16 {
    static constexpr std::size_t ancho = 16;
    static u64 iguales(const std::int8_t* control, std::int8_t b) {
        const __m128i grupo = _mm_load_si128(reinterpret_cast<const __m128i*>(control));
        return static_cast<unsigned>(_mm_movemask_epi8(_mm_cmpeq_epi8(_mm_set1_epi8(b), grupo)));
    }
};

struct De64 {
    static constexpr std::size_t ancho = 64;
    static u64 iguales(const std::int8_t* control, std::int8_t b) {
        return _mm512_cmpeq_epi8_mask(_mm512_set1_epi8(b), _mm512_load_si512(control));
    }
};
// endregion

struct alignas(64) Linea {
    std::int8_t bytes[64];
};

template <class Grupo>
struct Tabla {
    static constexpr std::size_t casillas = std::size_t{1} << 20;
    std::vector<Linea> control = std::vector<Linea>(casillas / 64);
    std::vector<u64> clave = std::vector<u64>(casillas);

    Tabla() {
        for (Linea& l : control)
            for (std::int8_t& b : l.bytes) b = vacia;
    }

    std::int8_t* bytes(std::size_t g) { return control[g * Grupo::ancho / 64].bytes + g * Grupo::ancho % 64; }
    static std::size_t grupo(u64 hash) { return (hash >> 7) % (casillas / Grupo::ancho); }

    void poner(u64 k) {
        const u64 hash = mezclar(k);
        std::size_t g = grupo(hash);
        for (std::size_t salto = 1; Grupo::iguales(bytes(g), vacia) == 0; ++salto)
            g = (g + salto) % (casillas / Grupo::ancho);
        const auto i = static_cast<std::size_t>(std::countr_zero(Grupo::iguales(bytes(g), vacia)));
        bytes(g)[i] = static_cast<std::int8_t>(hash & 127);
        clave[g * Grupo::ancho + i] = k;
    }

    // Cuántos grupos y cuántas claves se miran para saber que k no está.
    void contar(u64 k, long& grupos, long& claves) {
        const u64 hash = mezclar(k);
        std::size_t g = grupo(hash);
        for (std::size_t salto = 1;; ++salto) {
            ++grupos;
            claves += std::popcount(Grupo::iguales(bytes(g), static_cast<std::int8_t>(hash & 127)));
            if (Grupo::iguales(bytes(g), vacia) != 0) return;
            g = (g + salto) % (casillas / Grupo::ancho);
        }
    }
};

template <class Grupo>
void probar() {
    std::printf("grupos de %zu", Grupo::ancho);
    for (int dieciseisavos : {12, 14, 15}) {
        Tabla<Grupo> t;
        std::mt19937_64 azar(2026);
        for (std::size_t i = 0; i < t.casillas * static_cast<unsigned>(dieciseisavos) / 16; ++i) t.poner(azar());
        long grupos = 0, claves = 0;
        for (int j = 0; j < 500'000; ++j) t.contar(azar(), grupos, claves);
        std::printf("   %5.2f grupos %5.2f claves", double(grupos) / 500'000, double(claves) / 500'000);
    }
    std::puts("");
}

int main() {
    std::puts("una búsqueda que falla con la tabla a 12, 14 y 15 dieciseisavos");
    probar<De16>();
    probar<De64>();
}
