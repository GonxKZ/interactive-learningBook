#include <cstdio>
#include <string_view>
#include <vector>

constexpr int N = 1'000'000;
std::vector<int> siguiente(N);  // un camino: del 0 al 1, del 1 al 2…
std::vector<bool> visto(N);
int vistos = 0;

void con_llamadas(int v) {
    visto[v] = true;
    ++vistos;
    if (const int w = siguiente[v]; w != -1 && !visto[w]) con_llamadas(w);
    if (v == 0) std::puts("de vuelta en el primero");
}

void con_pila(int origen) {
    std::vector<int> pila{origen};
    while (!pila.empty()) {
        const int v = pila.back();
        pila.pop_back();
        if (visto[v]) continue;
        visto[v] = true;
        ++vistos;
        if (siguiente[v] != -1) pila.push_back(siguiente[v]);
    }
}

int main(int, char** palabras) {
    for (int v = 0; v < N; ++v) siguiente[v] = v + 1 < N ? v + 1 : -1;
    std::string_view(palabras[1]) == "llamadas" ? con_llamadas(0) : con_pila(0);
    std::printf("vistos: %d\n", vistos);
}
