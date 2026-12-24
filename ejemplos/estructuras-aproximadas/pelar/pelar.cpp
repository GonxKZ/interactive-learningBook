// ¿Cuántas casillas hacen falta para poder quitar todas las claves?
#include <cstdint>
#include <cstdio>
#include <initializer_list>
#include <vector>

using u32 = std::uint32_t;
using u64 = std::uint64_t;

static u64 mezcla(u64 x) {
    x ^= x >> 33;
    x *= 0xff51afd7ed558ccdu;
    x ^= x >> 33;
    x *= 0xc4ceb9fe1a85ec53u;
    return x ^ x >> 33;
}

// Un número entre 0 y n - 1 a partir de 32 bits al azar.
static u32 hasta(u32 azar, u64 n) {
    return static_cast<u32>(azar * n >> 32);
}

struct Tres {
    u32 s[3];
};

// region: sitios
// Con el filtro xor, una casilla en cada tercio de la tabla. Con el fuse,
// en tres segmentos seguidos, que empiezan en cualquier parte.
static Tres sitios(u64 clave, u64 segmentos, u64 largo) {
    const u64 a = mezcla(clave), b = mezcla(a);
    const u64 primero = hasta(static_cast<u32>(b >> 32), segmentos - 2);
    const auto en = [&](u64 cual, u64 azar) {
        const u32 dentro = hasta(static_cast<u32>(azar), largo);
        return static_cast<u32>((primero + cual) * largo + dentro);
    };
    return {{en(0, a), en(1, a >> 32), en(2, b)}};
}
// endregion

// Quita claves mientras quede alguna casilla con una sola.
static bool sale(u32 n, u64 segmentos, u64 largo, u64 semilla) {
    const u64 casillas = segmentos * largo;
    std::vector<u32> cuantas(casillas), juntas(casillas), solas;
    const auto de = [&](u32 i) {
        return sitios(semilla * 1'000'000'007 + i, segmentos, largo);
    };
    for (u32 i = 0; i < n; ++i)
        for (u32 s : de(i).s) ++cuantas[s], juntas[s] ^= i;
    for (u32 s = 0; s < casillas; ++s)
        if (cuantas[s] == 1) solas.push_back(s);
    u32 quitadas = 0;
    while (!solas.empty()) {
        const u32 s = solas.back();
        solas.pop_back();
        if (cuantas[s] != 1) continue;
        const u32 i = juntas[s];
        ++quitadas;
        for (u32 otra : de(i).s) {
            juntas[otra] ^= i;
            if (--cuantas[otra] == 1) solas.push_back(otra);
        }
    }
    return quitadas == n;
}

int main() {
    constexpr u32 n = 1'000'000;
    constexpr int veces = 10;
    std::puts("casillas por clave   xor   fuse");
    for (int centesimas : {108, 110, 112, 114, 118, 122, 123, 124}) {
        const u64 casillas = u64{n} * centesimas / 100;
        int con_xor = 0, con_fuse = 0;
        for (int v = 1; v <= veces; ++v) {
            con_xor += sale(n, 3, casillas / 3, v);
            constexpr u64 largo = 8192;
            con_fuse += sale(n, casillas / largo, largo, v);
        }
        std::printf("%14d,%02d   %3d   %4d\n", centesimas / 100,
                    centesimas % 100, con_xor, con_fuse);
    }
}
