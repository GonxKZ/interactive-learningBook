#include <array>
#include <print>

struct Pistolero {
    const char* nombre;
    bool vivo = true;
};
using Duelo = std::array<Pistolero, 2>;

// Cada uno, si está vivo, dispara al otro y acierta.
void uno_detras_de_otro(Duelo& duelo) {
    for (int i = 0; i < 2; i++)
        if (duelo[i].vivo) duelo[1 - i].vivo = false;
}

void a_la_vez(Duelo& duelo) {
    const Duelo antes = duelo;  // todos leen de aquí
    for (int i = 0; i < 2; i++)
        if (antes[i].vivo) duelo[1 - i].vivo = false;
}

void contar(const char* como, const Duelo& duelo) {
    std::print("{}:", como);
    for (const Pistolero& p : duelo) std::print("  {} {}", p.nombre, p.vivo ? "vive" : "muere");
    std::println("");
}

int main() {
    Duelo uno{{{"Ana"}, {"Blas"}}}, otro{{{"Blas"}, {"Ana"}}}, copia = uno;
    uno_detras_de_otro(uno);
    uno_detras_de_otro(otro);
    a_la_vez(copia);
    contar("primero Ana ", uno);
    contar("primero Blas", otro);
    contar("con copia   ", copia);
}
