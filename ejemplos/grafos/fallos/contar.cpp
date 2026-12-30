#include <cstdint>
#include <cstdio>
#include <memory>
#include <random>
#include <utility>
#include <vector>

// region: cache
/** Una caché de 1 MiB con ocho sitios por conjunto, como la L2 de este procesador. Cuenta los fallos de cada array. */
struct Cache {
    enum { CONJUNTOS = 2048, VIAS = 8 };
    std::uint64_t lineas[CONJUNTOS][VIAS] = {};
    void mirar(const void* p, std::uint64_t& fallos) {
        const std::uint64_t linea = reinterpret_cast<std::uintptr_t>(p) / 64;
        std::uint64_t anterior = linea;
        for (std::uint64_t& sitio : lineas[linea % CONJUNTOS]) {
            const std::uint64_t estaba = std::exchange(sitio, anterior);
            if (estaba == linea) return;
            anterior = estaba;
        }
        ++fallos;
    }
};
// endregion

/** Un array que se lo cuenta a la caché cada vez que se toca una casilla. */
struct Espiado {
    std::vector<std::uint32_t> datos;
    Cache& cache;
    std::uint64_t fallos = 0;
    std::uint32_t& operator[](std::size_t i) { return cache.mirar(&datos[i], fallos), datos[i]; }
};

struct Cuentas {
    std::uint64_t cola, inicio, vecinos, padre, bits;
};

Cuentas recorrer(const std::vector<std::uint32_t>& ini, const std::vector<std::uint32_t>& vec, bool con_bits) {
    const std::size_t n = ini.size() - 1;
    const auto cache = std::make_unique<Cache>();
    Espiado inicio{ini, *cache}, vecinos{vec, *cache};
    Espiado padre{std::vector<std::uint32_t>(n), *cache}, cola{std::vector<std::uint32_t>(n), *cache};
    Espiado vistos{std::vector<std::uint32_t>(n / 32 + 1), *cache};
    constexpr std::uint32_t NADIE = -1;
    // region: recorrer
    for (std::uint32_t v = 0; v < n; ++v) padre[v] = NADIE;
    std::size_t entran = 0;
    cola[entran++] = 0;
    padre[0] = 0;
    vistos[0] |= 1;
    for (std::size_t sale = 0; sale < entran; ++sale) {
        const std::uint32_t v = cola[sale], desde = inicio[v], hasta = inicio[v + 1];
        for (std::uint32_t k = desde; k < hasta; ++k) {
            const std::uint32_t w = vecinos[k];
            if (con_bits) {
                std::uint32_t& palabra = vistos[w / 32];
                if (palabra >> w % 32 & 1) continue;
                palabra |= 1u << w % 32;
            } else if (padre[w] != NADIE) {
                continue;
            }
            padre[w] = v;
            cola[entran++] = w;
        }
    }
    // endregion
    return {cola.fallos, inicio.fallos, vecinos.fallos, padre.fallos, vistos.fallos};
}

int main() {
    constexpr std::uint32_t N = 1 << 22, M = 1 << 25;
    std::mt19937 azar(5);
    // Cada pareja al azar son dos aristas, una en cada sentido.
    std::vector<std::uint32_t> a(M / 2), b(M / 2), inicio(N + 1), vecinos(M);
    for (std::uint32_t i = 0; i < M / 2; ++i) a[i] = azar() % N, b[i] = azar() % N, ++inicio[a[i] + 1], ++inicio[b[i] + 1];
    for (std::uint32_t v = 0; v < N; ++v) inicio[v + 1] += inicio[v];
    std::vector<std::uint32_t> libre(inicio.begin(), inicio.end() - 1);
    for (std::uint32_t i = 0; i < M / 2; ++i) vecinos[libre[a[i]]++] = b[i], vecinos[libre[b[i]]++] = a[i];

    const Cuentas sin = recorrer(inicio, vecinos, false), con = recorrer(inicio, vecinos, true);
    const auto fila = [](const char* que, double tope, std::uint64_t uno, std::uint64_t otro) {
        std::printf("%-26s %8.1f %12.1f %12.1f\n", que, tope / 1e6, uno / 1e6, otro / 1e6);
    };
    const double n = N, m = M;
    std::puts("millones de líneas          la cuenta      una caché  con los bits");
    fila("la cola", 2 * n / 16, sin.cola, con.cola);
    fila("inicio", n, sin.inicio, con.inicio);
    fila("vecinos", 2 * n + m / 16, sin.vecinos, con.vecinos);
    fila("padre", n / 16 + m, sin.padre, con.padre);
    fila("los bits", 0, sin.bits, con.bits);
    fila("en total", 51 * n / 16 + 17 * m / 16, sin.cola + sin.inicio + sin.vecinos + sin.padre + sin.bits,
         con.cola + con.inicio + con.vecinos + con.padre + con.bits);
}
