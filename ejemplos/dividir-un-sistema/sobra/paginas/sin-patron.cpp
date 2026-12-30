#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

struct Capitulo {
    std::string titulo;
    int paginas;
};

// region: directo
void escribir(std::vector<Capitulo> capitulos) {
    std::ranges::sort(capitulos, {}, &Capitulo::paginas);
    for (const Capitulo& c : capitulos) std::cout << c.titulo << '\n';
}
// endregion

int main() {
    escribir({{"procesos", 41}, {"hilos", 38}, {"memoria virtual", 52}});
}
