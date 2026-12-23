#include <algorithm>
#include <cstdio>
#include <functional>
#include <random>
#include <vector>

using Lista = std::vector<int>;
using Juntar = std::function<void(const Lista&, std::vector<int>, Lista&, int)>;
long comparaciones = 0, copias = 0;

bool menor(int a, int b) { return ++comparaciones, a < b; }

// region: olvidar
/** Mira el primero de cada trozo que no se haya acabado y saca el menor. La siguiente vez no se acuerda de nada. */
void olvidando(const Lista& de, std::vector<int> cortes, Lista& a, int hasta) {
    const std::vector<int> finales(cortes.begin() + 1, cortes.end());
    for (int sale = cortes[0]; sale < hasta; ++sale) {
        int cual = -1;
        for (int t = 0; t < static_cast<int>(finales.size()); ++t)
            if (cortes[t] < finales[t] && (cual < 0 || menor(de[cortes[t]], de[cortes[cual]]))) cual = t;
        a[sale] = de[cortes[cual]++];
        ++copias;
    }
}
// endregion

// region: recordar
/** Guarda los trozos en el orden de su primer número. Al sacar uno solo hay que buscarle sitio al que le sigue. */
void recordando(const Lista& de, std::vector<int> cortes, Lista& a, int hasta) {
    const std::vector<int> finales(cortes.begin() + 1, cortes.end());
    std::vector<int> turno;
    const auto poner = [&](int t) {
        if (cortes[t] == finales[t]) return;
        const auto va_antes = [&](int otro) { return menor(de[cortes[otro]], de[cortes[t]]); };
        turno.insert(std::ranges::find_if_not(turno, va_antes), t);
    };
    int sale = cortes[0];
    for (int t = 0; t < static_cast<int>(finales.size()); ++t) poner(t);
    while (sale < hasta) {
        const int t = turno.front();
        turno.erase(turno.begin());
        a[sale++] = de[cortes[t]++];
        ++copias;
        poner(t);
    }
}
// endregion

void ordenar(Lista& lista, Lista& otra, int desde, int hasta, int trozos, const Juntar& juntar) {
    if (hasta - desde < 2) return;
    std::vector<int> cortes;
    for (int t = 0; t <= trozos; ++t) cortes.push_back(desde + static_cast<int>(1L * (hasta - desde) * t / trozos));
    for (int t = 0; t < trozos; ++t) ordenar(otra, lista, cortes[t], cortes[t + 1], trozos, juntar);
    juntar(otra, cortes, lista, hasta);
}

int main() {
    constexpr int N = 531441;  // 3 multiplicado por sí mismo doce veces
    Lista lista(N);
    std::mt19937 azar(4);
    for (int& x : lista) x = static_cast<int>(azar() >> 1);
    Lista bien = lista;
    std::ranges::sort(bien);

    const struct {
        const char* nombre;
        int trozos;
        Juntar juntar;
    } todas[] = {{"dos trozos", 2, olvidando}, {"tres, olvidando", 3, olvidando}, {"tres, recordando", 3, recordando}};
    std::printf("%d números        comparaciones   copias   (por número)\n", N);
    for (const auto& [nombre, trozos, juntar] : todas) {
        Lista una = lista, otra = lista;
        comparaciones = copias = 0;
        ordenar(una, otra, 0, N, trozos, juntar);
        std::printf("%-20s %14.2f %8.2f   %s\n", nombre, 1.0 * comparaciones / N, 1.0 * copias / N, una == bien ? "" : "MAL");
    }
}
