#include <array>
#include <cstdint>
#include <cstdlib>
#include <print>
#include <string_view>
#include <vector>

struct Plano {
    float a, b, c, d;
};

// region: juntas
struct Esfera {
    float x, y, z, radio;
};

int de_una_en_una(const std::vector<Esfera>& e,
                  const std::array<Plano, 6>& planos, int* visto) {
    int n = 0;
    for (std::size_t i = 0; i < e.size(); ++i) {
        bool dentro = true;
        for (const Plano& p : planos)
            if (p.a * e[i].x + p.b * e[i].y + p.c * e[i].z + p.d <
                -e[i].radio) {
                dentro = false;
                break;
            }
        visto[i] = dentro;
        n += dentro;
    }
    return n;
}
// endregion

// region: columnas
struct Esferas {
    std::vector<float> x, y, z, radio;
};

int por_columnas(const Esferas& e, const std::array<Plano, 6>& planos,
                 int* visto) {
    const std::size_t n = e.x.size();
    const float *x = e.x.data(), *y = e.y.data(), *z = e.z.data();
    const float* radio = e.radio.data();
    int cuantas = 0;
    for (std::size_t i = 0; i < n; ++i) {
        int dentro = 1;
        for (std::size_t k = 0; k < 6; ++k) {
            const Plano& p = planos[k];
            dentro &=
                p.a * x[i] + p.b * y[i] + p.c * z[i] + p.d >= -radio[i];
        }
        visto[i] = dentro;
        cuantas += dentro;
    }
    return cuantas;
}
// endregion

int main(int, char** argv) {
    const std::string_view como = argv[1];
    const std::size_t n = std::strtoul(argv[2], nullptr, 10);
    // Un frustum que mira hacia -z, con 45 grados a cada lado.
    const float r = 0.70710678F;
    const std::array<Plano, 6> planos{{{r, 0, -r, 0}, {-r, 0, -r, 0}, {0, r, -r, 0},
                                       {0, -r, -r, 0}, {0, 0, -1, -1}, {0, 0, 1, 500}}};
    std::vector<Esfera> juntas(100'000);
    Esferas columnas;
    std::uint32_t s = 2005;
    const auto azar = [&] { s ^= s << 13, s ^= s >> 17, s ^= s << 5; return static_cast<float>(s % 100'000) / 100; };
    for (Esfera& e : juntas) {
        e = {azar() - 500, azar() - 500, azar() - 500, 1 + azar() / 200};
        columnas.x.push_back(e.x), columnas.y.push_back(e.y), columnas.z.push_back(e.z), columnas.radio.push_back(e.radio);
    }
    juntas.resize(n);
    columnas.x.resize(n);
    std::vector<int> visto(100'000);
    const int quedan = como == "juntas" ? de_una_en_una(juntas, planos, visto.data()) : por_columnas(columnas, planos, visto.data());
    std::uint64_t h = 0;
    for (int v : visto) h = h * 31 + static_cast<std::uint64_t>(v);
    std::println("quedan {}, huella {:x}", quedan, h);
}
