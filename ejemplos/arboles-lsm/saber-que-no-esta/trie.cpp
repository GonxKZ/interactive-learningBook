#include <array>
#include <format>
#include <print>
#include <random>
#include <string>
#include <vector>

// Un nodo tiene un hijo por cifra. El 0 quiere decir que no hay hijo.
std::vector<std::array<int, 10>> nodos(1);

void mete(const std::string& cuenta) {
    int aqui = 0;
    for (char cifra : cuenta) {
        if (nodos[aqui][cifra - '0'] == 0) {
            nodos[aqui][cifra - '0'] = static_cast<int>(nodos.size());
            nodos.emplace_back();
        }
        aqui = nodos[aqui][cifra - '0'];
    }
}

// Cuántas cifras hay que mirar para saber si está.
int cifras_miradas(const std::string& cuenta) {
    int aqui = 0, miradas = 0;
    for (char cifra : cuenta) {
        ++miradas;
        aqui = nodos[aqui][cifra - '0'];
        if (aqui == 0) break;
    }
    return miradas;
}

int main() {
    std::mt19937 azar(1995);
    auto cuenta = [&] {
        return std::format("{:08}", azar() % 100'000'000);
    };
    for (int i = 0; i < 100'000; ++i) mete(cuenta());

    std::array<int, 9> paradas{};
    for (int i = 0; i < 10'000; ++i) ++paradas[cifras_miradas(cuenta())];
    for (int cifras = 1; cifras <= 8; ++cifras)
        std::println("{} cifras: {:5}", cifras, paradas[cifras]);
}
