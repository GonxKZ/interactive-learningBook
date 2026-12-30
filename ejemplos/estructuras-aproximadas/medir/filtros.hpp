#pragma once

#include <array>
#include <bit>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <memory>
#include <span>
#include <utility>
#include <vector>

using u8 = std::uint8_t;
using u32 = std::uint32_t;
using u64 = std::uint64_t;
using Claves = std::span<const u64>;

inline u64 mezcla(u64 x) {
    x ^= x >> 33;
    x *= 0xff51afd7ed558ccdu;
    x ^= x >> 33;
    x *= 0xc4ceb9fe1a85ec53u;
    return x ^ x >> 33;
}

// De un número cualquiera a uno entre 0 y n - 1, sin dividir.
inline u64 hasta(u64 azar, u64 n) {
    using doble = unsigned __int128;
    return static_cast<u64>(doble{azar} * n >> 64);
}

// Memoria que empieza donde empieza una línea de caché.
template <class T>
struct EnLineas {
    struct alignas(64) Linea {
        std::byte bytes[64];
    };
    std::unique_ptr<Linea[]> lineas;
    std::size_t cuantas;

    explicit EnLineas(std::size_t bytes)
        : lineas(std::make_unique<Linea[]>(bytes / 64 + 1)),
          cuantas(bytes / 64 + 1) {}
    T* datos() const { return reinterpret_cast<T*>(lineas.get()); }
};

// Cada filtro recibe las claves juntas. `mira` se llama con cada dirección
// que se lee, para poder contar las líneas.
constexpr auto sin_mirar = [](const void*) {};

struct Exacta {
    static constexpr const char* nombre = "tabla con las claves";
    EnLineas<u64> tabla;
    u64 mascara, bits;

    explicit Exacta(Claves claves)
        : tabla(std::bit_ceil(claves.size() * 3 / 2) * 8),
          mascara(std::bit_ceil(claves.size() * 3 / 2) - 1),
          bits((mascara + 1) * 64) {
        for (u64 c : claves) {
            u64 i = mezcla(c) & mascara;
            while (tabla.datos()[i] != 0) i = (i + 1) & mascara;
            tabla.datos()[i] = c;
        }
    }
    bool quiza(u64 clave, const auto& mira) const {
        for (u64 i = mezcla(clave) & mascara;; i = (i + 1) & mascara) {
            mira(&tabla.datos()[i]);
            if (tabla.datos()[i] == clave) return true;
            if (tabla.datos()[i] == 0) return false;
        }
    }
};

// region: clasico
struct Bloom {
    static constexpr const char* nombre = "Bloom, siete sitios";
    u64 bits;
    EnLineas<u64> palabras;

    explicit Bloom(Claves claves)
        : bits(claves.size() * 10), palabras(bits / 8) {
        for (u64 c : claves) {
            u64 h = mezcla(c);
            const u64 salto = mezcla(h);
            for (int i = 0; i < 7; ++i, h += salto) {
                const u64 b = hasta(h, bits);
                palabras.datos()[b / 64] |= u64{1} << b % 64;
            }
        }
    }
    bool quiza(u64 clave, const auto& mira) const {
        u64 h = mezcla(clave);
        const u64 salto = mezcla(h);
        for (int i = 0; i < 7; ++i, h += salto) {
            const u64 b = hasta(h, bits);
            mira(&palabras.datos()[b / 64]);
            if ((palabras.datos()[b / 64] >> b % 64 & 1) == 0)
                return false;
        }
        return true;
    }
};
// endregion

// region: bloques
struct PorBloques {
    static constexpr const char* nombre = "siete en una línea";
    u64 bloques, bits;
    EnLineas<u64> palabras;

    explicit PorBloques(Claves claves)
        : bloques(claves.size() * 10 / 512 + 1), bits(bloques * 512),
          palabras(bits / 8) {
        for (u64 c : claves) {
            const u64 h = mezcla(c);
            u64* bloque = &palabras.datos()[hasta(h, bloques) * 8];
            u64 resto = mezcla(h);
            for (int i = 0; i < 7; ++i, resto >>= 9)
                bloque[resto % 512 / 64] |= u64{1} << resto % 64;
        }
    }
    bool quiza(u64 clave, const auto& mira) const {
        const u64 h = mezcla(clave);
        const u64* bloque = &palabras.datos()[hasta(h, bloques) * 8];
        u64 resto = mezcla(h);
        for (int i = 0; i < 7; ++i, resto >>= 9) {
            mira(&bloque[resto % 512 / 64]);
            if ((bloque[resto % 512 / 64] >> resto % 64 & 1) == 0)
                return false;
        }
        return true;
    }
};
// endregion

// region: sin-saltos
// Los mismos bits que el anterior, pero mira los siete siempre.
struct SinSaltos : PorBloques {
    static constexpr const char* nombre = "lo mismo, sin saltos";
    using PorBloques::PorBloques;

    bool quiza(u64 clave, const auto& mira) const {
        const u64 h = mezcla(clave);
        const u64* bloque = &palabras.datos()[hasta(h, bloques) * 8];
        mira(bloque);
        u64 resto = mezcla(h), todos = 1;
        for (int i = 0; i < 7; ++i, resto >>= 9)
            todos &= bloque[resto % 512 / 64] >> resto % 64;
        return todos != 0;
    }
};
// endregion

// region: cuco
// Cuatro huellas de doce bits en seis bytes. El cero quiere decir vacío.
struct Cuco {
    static constexpr const char* nombre = "cuco, huella de 12 bits";
    static constexpr u64 seis = (u64{1} << 48) - 1;
    static constexpr u64 unos = 0x001001001001;
    u64 mascara, bits, perdidas = 0;
    std::vector<u8> tabla;

    explicit Cuco(Claves claves)
        : mascara(std::bit_ceil(claves.size() / 4) - 1),
          bits((mascara + 1) * 48), tabla((mascara + 1) * 6 + 2) {
        u64 azar = 1;
        for (u64 c : claves) perdidas += !mete(c, azar);
    }

    u64 lee(u64 cubo) const {
        u64 c;
        std::memcpy(&c, &tabla[cubo * 6], 8);
        return c & seis;
    }
    void escribe(u64 cubo, u64 c) { std::memcpy(&tabla[cubo * 6], &c, 6); }
    static u64 huella(u64 h) { return (h >> 48) % 4095 + 1; }
    u64 el_otro(u64 cubo, u64 f) const {
        return (cubo ^ mezcla(f)) & mascara;
    }

    bool cabe(u64 cubo, u64 f) {
        const u64 c = lee(cubo);
        for (int i = 0; i < 48; i += 12)
            if ((c >> i & 4095) == 0) {
                escribe(cubo, c | f << i);
                return true;
            }
        return false;
    }
    bool mete(u64 clave, u64& azar) {
        const u64 h = mezcla(clave);
        u64 f = huella(h), cubo = h & mascara;
        if (cabe(cubo, f) || cabe(el_otro(cubo, f), f)) return true;
        for (int vez = 0; vez < 500; ++vez) {
            azar = mezcla(azar + 1);
            const u64 i = azar % 4 * 12, c = lee(cubo);
            escribe(cubo, (c & ~(u64{4095} << i)) | f << i);
            f = c >> i & 4095;
            cubo = el_otro(cubo, f);
            if (cabe(cubo, f)) return true;
        }
        return false;
    }

    // Pone a cero la huella que se busca, y mira si ha salido algún cero.
    static bool esta(u64 cubo, u64 f) {
        const u64 x = cubo ^ f * unos;
        return ((x - unos) & ~x & unos << 11) != 0;
    }
    bool quiza(u64 clave, const auto& mira) const {
        const u64 h = mezcla(clave), f = huella(h), cubo = h & mascara;
        const u64 otro = el_otro(cubo, f);
        mira(&tabla[cubo * 6]);
        mira(&tabla[otro * 6]);
        return esta(lee(cubo), f) | esta(lee(otro), f);
    }
};
// endregion

// region: tres
// El xor y el fuse solo se distinguen en qué tres casillas le tocan a cada
// clave.
template <bool FUSE>
struct DeTres {
    static constexpr const char* nombre =
        FUSE ? "binary fuse de 8 bits" : "xor de 8 bits";
    u64 largo, segmentos, bits, semilla = 0;
    std::vector<u8> tabla;

    std::array<u64, 3> sitios(u64 h) const {
        const u64 otro = mezcla(h ^ semilla), mas = mezcla(otro);
        const u64 primero = FUSE ? hasta(otro, segmentos - 2) * largo : 0;
        return {primero + hasta(h, largo),
                primero + largo + hasta(h << 32, largo),
                primero + 2 * largo + hasta(mas, largo)};
    }
    bool quiza(u64 clave, const auto& mira) const {
        const u64 h = mezcla(clave ^ semilla);
        const auto [a, b, c] = sitios(h);
        mira(&tabla[a]), mira(&tabla[b]), mira(&tabla[c]);
        const auto huella = static_cast<u8>(mezcla(h));
        return (tabla[a] ^ tabla[b] ^ tabla[c]) == huella;
    }
    // endregion

    static std::pair<u64, u64> medidas(std::size_t claves) {
        const double n = static_cast<double>(claves);
        if constexpr (!FUSE)
            return {(static_cast<u64>(1.23 * n) + 32) / 3 + 1, 3};
        const double crece = std::max(1.0, std::log(1e6) / std::log(n));
        const u64 largo = u64{1} << static_cast<int>(
                              std::log(n) / std::log(3.33) + 2.25);
        const auto casillas = static_cast<u64>((0.875 + 0.25 * crece) * n);
        return {largo, std::max<u64>(casillas / largo + 1, 3)};
    }

    explicit DeTres(Claves claves) {
        std::tie(largo, segmentos) = medidas(claves.size());
        tabla.resize(largo * segmentos);
        bits = tabla.size() * 8;
        while (!construye(claves)) semilla = mezcla(semilla + 1);
    }

    bool construye(Claves claves) {
        std::vector<u32> cuantas(tabla.size());
        std::vector<u64> juntas(tabla.size());
        for (u64 c : claves) {
            const u64 h = mezcla(c ^ semilla);
            for (u64 s : sitios(h)) ++cuantas[s], juntas[s] ^= h;
        }
        std::vector<std::pair<u64, u32>> orden;
        std::vector<u32> solas;
        orden.reserve(claves.size());
        for (u32 s = 0; s < tabla.size(); ++s)
            if (cuantas[s] == 1) solas.push_back(s);
        while (!solas.empty()) {
            const u32 s = solas.back();
            solas.pop_back();
            if (cuantas[s] != 1) continue;
            const u64 h = juntas[s];
            orden.emplace_back(h, s);
            for (u64 otra : sitios(h)) {
                juntas[otra] ^= h;
                if (--cuantas[otra] == 1)
                    solas.push_back(static_cast<u32>(otra));
            }
        }
        if (orden.size() != claves.size()) return false;
        for (std::size_t i = orden.size(); i-- > 0;) {
            const auto [h, suya] = orden[i];
            const auto [a, b, c] = sitios(h);
            tabla[suya] = 0;
            const auto huella = static_cast<u8>(mezcla(h));
            tabla[suya] = huella ^ tabla[a] ^ tabla[b] ^ tabla[c];
        }
        return true;
    }
};
