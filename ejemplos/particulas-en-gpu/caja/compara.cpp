// ./compara UNO OTRO compara dos volcados. ./compara UNO dice cómo está la caja.
#include <algorithm>
#include <bit>
#include <cmath>
#include <cstdio>
#include <vector>

struct Una {
    unsigned bits[4];  // x, y, vx, vy
    double numero(int k) const { return std::bit_cast<float>(bits[k]); }
};

static std::vector<Una> leer(const char *archivo) {
    std::vector<Una> todas;
    std::FILE *f = std::fopen(archivo, "r");
    unsigned id;
    for (Una u; std::fscanf(f, "%u %x %x %x %x", &id, &u.bits[0], &u.bits[1], &u.bits[2], &u.bits[3]) == 5;)
        todas.push_back(u);
    std::fclose(f);
    return todas;
}

int main(int cuantos, char **argumentos) {
    std::vector<Una> a = leer(argumentos[1]);
    if (cuantos == 2) {
        double altura = 0, energia = 0;
        for (const Una &p : a) {
            altura += p.numero(1);
            energia += (std::pow(p.numero(2), 2) + std::pow(p.numero(3), 2)) / 2;
        }
        std::printf("%zu partículas   altura media %5.2f   energía cinética media %4.2f\n", a.size(),
                    altura / a.size(), energia / a.size());
        return 0;
    }
    std::vector<Una> b = leer(argumentos[2]);
    int distintas = 0;
    double lejos = 0;
    for (std::size_t i = 0; i < a.size(); ++i) {
        distintas += !std::equal(a[i].bits, a[i].bits + 4, b[i].bits);
        lejos = std::max(lejos, std::hypot(a[i].numero(0) - b[i].numero(0), a[i].numero(1) - b[i].numero(1)));
    }
    std::printf("%6d distintas, a %.7f la que más\n", distintas, lejos);
}
