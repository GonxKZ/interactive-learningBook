#include <algorithm>
#include <bit>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <string_view>
#include <vector>

using u64 = std::uint64_t;

static u64 mezcla(u64 x) {
    x ^= x >> 33;
    x *= 0xff51afd7ed558ccdu;
    x ^= x >> 33;
    x *= 0xc4ceb9fe1a85ec53u;
    return x ^ x >> 33;
}

// region: registros
struct Distintos {
    int b;  // con b bits se elige el registro
    std::vector<std::uint8_t> registros;

    explicit Distintos(int bits) : b(bits), registros(1u << bits) {}

    void mete(u64 clave) {
        const u64 h = mezcla(clave);
        const u64 cual = h >> (64 - b), resto = h << b;
        const int ceros = std::min(std::countl_zero(resto), 64 - b);
        auto& r = registros[cual];
        r = std::max(r, static_cast<std::uint8_t>(ceros + 1));
    }
// endregion

    // region: estima
    double sin_corregir() const {
        const double m = static_cast<double>(registros.size());
        const double alfa = 0.7213 / (1 + 1.079 / m);
        double suma = 0;
        for (int r : registros) suma += std::ldexp(1.0, -r);
        return alfa * m * m / suma;
    }

    double estima() const {
        const double m = static_cast<double>(registros.size());
        const double e = sin_corregir();
        const auto vacios = std::ranges::count(registros, 0);
        if (e <= 2.5 * m && vacios > 0)
            return m * std::log(m / static_cast<double>(vacios));
        return e;
    }
    // endregion

    // region: une
    void une(const Distintos& otro) {
        for (std::size_t j = 0; j < registros.size(); ++j)
            registros[j] = std::max(registros[j], otro.registros[j]);
    }
    // endregion
};

static void escribe(const char* antes, double x, int cifras) {
    char texto[32];
    std::snprintf(texto, sizeof texto, "%.*f", cifras, x);
    for (char& c : texto)
        if (c == '.') c = ',';
    std::printf("%s%8s", antes, texto);
}

static void crecer() {
    Distintos d(7);
    u64 van = 0;
    std::puts("distintos  sin corregir    dice   vacíos   el mayor");
    for (u64 hasta : {0u, 10u, 100u, 300u, 1000u, 10'000u, 1'000'000u}) {
        while (van < hasta) d.mete(++van);
        std::printf("%9ld  %12.0f %7.0f %8ld %10d\n",
                    static_cast<long>(hasta), d.sin_corregir(), d.estima(),
                    std::ranges::count(d.registros, 0),
                    std::ranges::max(d.registros));
    }
    for (u64 i = 1; i <= 1'000'000; ++i) d.mete(i);
    std::printf("y después de ver el millón otra vez, %.0f\n", d.estima());
}

static void muchas() {
    constexpr u64 n = 100'000;
    constexpr int veces = 1000;
    std::puts("registros   de media  típico  1,04/raíz"
              "   a 1   a 2   a 3");
    for (int b : {4, 6, 8, 10, 12, 14}) {
        double suma = 0, cuadrados = 0;
        std::vector<double> errores;
        for (int v = 0; v < veces; ++v) {
            Distintos d(b);
            const u64 base = mezcla(static_cast<u64>(v + 1));
            for (u64 i = 0; i < n; ++i) d.mete(base + i);
            const double error = d.estima() / n - 1;
            errores.push_back(error);
            suma += error;
            cuadrados += error * error;
        }
        const double tipico = 1.04 / std::sqrt(1 << b);
        std::printf("%9d", 1 << b);
        escribe("  ", 100 * suma / veces, 2);
        escribe("", 100 * std::sqrt(cuadrados / veces), 2);
        escribe("  ", 100 * tipico, 2);
        for (int k : {1, 2, 3}) {
            const auto dentro = [&](double x) {
                return std::abs(x) <= k * tipico;
            };
            const auto cuantos = std::ranges::count_if(errores, dentro);
            std::printf("  %4ld", cuantos * 100 / veces);
        }
        std::puts("");
    }
}

static int unir() {
    constexpr u64 n = 1'000'000;
    std::puts("comunes   la unión    dice   restando sale");
    for (u64 comunes : {500'000u, 50'000u, 5'000u}) {
        Distintos lunes(11), martes(11), los_dos(11);
        for (u64 i = 1; i <= n; ++i) {
            lunes.mete(i), los_dos.mete(i);
            martes.mete(n - comunes + i), los_dos.mete(n - comunes + i);
        }
        const double a = lunes.estima(), b = martes.estima();
        lunes.une(martes);
        if (lunes.registros != los_dos.registros) return 1;
        const double todos = lunes.estima();
        std::printf("%7ld  %9ld %7.0f %14.0f\n",
                    static_cast<long>(comunes),
                    static_cast<long>(2 * n - comunes), todos,
                    a + b - todos);
    }
    return 0;
}

int main(int, char** argumentos) {
    const std::string_view que = argumentos[1];
    if (que == "unir") return unir();
    que == "crecer" ? crecer() : muchas();
}
