#include <cstdio>
#include <string>
#include <vector>

/** Los tubos de la red de agua, en orden: de dónde, a dónde y cuánto cabe. */
struct Tubo {
    char de, a;
    int cabe;
};
const std::vector<Tubo> TUBOS{{'P', 'A', 4}, {'P', 'C', 3}, {'A', 'D', 4}, {'A', 'B', 3},
                              {'C', 'D', 3}, {'B', 'D', 2}, {'D', 'V', 3}, {'B', 'V', 4}};

/** Una suma de tubos, cada uno con su número delante, y lo que vale. */
struct Fila {
    std::vector<int> por = std::vector<int>(TUBOS.size());
    int vale = 0;
};

void escribir(const char* que, const char* signo, const Fila& f) {
    std::printf("%-22s", que);
    for (const int x : f.por) x == 0 ? std::printf("   .") : std::printf("%4d", x);
    std::printf("  %s %d\n", signo, f.vale);
}

int main() {
    std::printf("%-22s", "");
    for (const Tubo& t : TUBOS) std::printf("  %c%c", t.de, t.a);
    std::puts("");
    // region: sumar
    Fila suma;
    const auto sumar = [&](const char* que, const char* signo, const Fila& f) {
        escribir(que, signo, f);
        for (std::size_t t = 0; t < TUBOS.size(); ++t) suma.por[t] += f.por[t];
        suma.vale += f.vale;
    };
    for (const char nudo : {'A', 'C', 'D'}) {
        Fila f;
        for (std::size_t t = 0; t < TUBOS.size(); ++t) f.por[t] = (TUBOS[t].a == nudo) - (TUBOS[t].de == nudo);
        sumar((std::string("en ") + nudo + ", entra - sale").c_str(), " =", f);
    }
    for (const std::size_t t : {3uz, 6uz}) {
        Fila f;
        f.por[t] = 1, f.vale = TUBOS[t].cabe;
        sumar((std::string("por ") + TUBOS[t].de + TUBOS[t].a + " no cabe más").c_str(), "<=", f);
    }
    escribir("todo junto", "<=", suma);
    // endregion
}
