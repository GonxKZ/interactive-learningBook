// Lo que se gasta en un `if` cuando los fragmentos van de 32 en 32.
#include <array>
#include <print>
#include <random>
#include <vector>

constexpr int LADO = 512, ANCHO = 8, ALTO = 4;  // 32 fragmentos por grupo
constexpr int CARO = 100, BARATO = 10;          // instrucciones de cada rama

using Mascara = std::vector<bool>;  // cierto donde toca la rama cara

struct Cuenta {
    long pedidas = 0, gastadas = 0;
    int mezclados = 0;
};

Cuenta contar(const Mascara& cara) {
    Cuenta n;
    for (int f = 0; f < LADO; f += ALTO)
        for (int c = 0; c < LADO; c += ANCHO) {
            // region: grupo
            int caros = 0;
            for (int i = 0; i < ANCHO * ALTO; ++i)
                caros += cara[std::size_t((f + i / ANCHO) * LADO + c + i % ANCHO)];
            const int baratos = ANCHO * ALTO - caros;
            // El grupo entero pasa por cada rama que alguno necesite.
            const int pasos = (caros > 0 ? CARO : 0) + (baratos > 0 ? BARATO : 0);
            n.gastadas += pasos * (caros + baratos);
            n.pedidas += caros * CARO + baratos * BARATO;
            // endregion
            n.mezclados += caros > 0 && baratos > 0;
        }
    return n;
}

void ensena(const char* como, double gastado, double mezclados) {
    std::println("{:<28}{:5.1f} %{:14.1f} %", como, gastado, mezclados);
}

int main() {
    std::mt19937 azar(34);
    Mascara juntos(LADO * LADO), sueltos(LADO * LADO);
    // Una mancha redonda que ocupa un décimo de la pantalla.
    int cuantos = 0;
    for (int f = 0; f < LADO; ++f)
        for (int c = 0; c < LADO; ++c) {
            const int x = c - 250, y = f - 250;
            juntos[std::size_t(f * LADO + c)] = x * x + y * y < LADO * LADO / 31.4159;
            cuantos += juntos[std::size_t(f * LADO + c)];
        }
    // Los mismos, repartidos al azar.
    sueltos = juntos;
    for (std::size_t i = sueltos.size() - 1; i > 0; --i) {
        const std::size_t j = azar() % (i + 1);
        const bool t = sueltos[i];
        sueltos[i] = sueltos[j], sueltos[j] = t;
    }
    std::println("{} fragmentos, y {} van por la rama cara", LADO * LADO, cuantos);
    std::println("{:28}{:>7}{:>16}", "", "trabajo", "grupos a medias");
    constexpr double LAS_DOS = double{LADO} * LADO * (CARO + BARATO) / 100;
    constexpr double GRUPOS = double{LADO} * LADO / (ANCHO * ALTO) / 100;
    const Cuenta mancha = contar(juntos), azarosa = contar(sueltos);
    ensena("cada uno por su cuenta", double(mancha.pedidas) / LAS_DOS, 0);
    ensena("los caros, en una mancha", double(mancha.gastadas) / LAS_DOS, mancha.mezclados / GRUPOS);
    ensena("los caros, al azar", double(azarosa.gastadas) / LAS_DOS, azarosa.mezclados / GRUPOS);
    ensena("todos, por las dos ramas", 100, 0);
}
