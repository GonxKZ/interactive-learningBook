// ¿Cuántas comas separan campos? Las que van entre comillas no cuentan.
#include <array>
#include <cstdio>
#include <string>
#include <string_view>
#include <vector>

// region: recorrer
struct Fin {
    int comas;
    bool dentro;  // de unas comillas
};

Fin recorrer(std::string_view texto, bool dentro) {
    int comas = 0;
    for (char c : texto) {
        if (c == '"') dentro = !dentro;
        else if (c == ',' && !dentro) ++comas;
    }
    return {comas, dentro};
}
// endregion

// region: trozo
// Lo que le pasa a un trozo si se empieza fuera de las comillas, y si
// se empieza dentro.
using Trozo = std::array<Fin, 2>;

Trozo mirar(std::string_view texto) {
    return {recorrer(texto, false), recorrer(texto, true)};
}

Trozo juntar(const Trozo& a, const Trozo& b) {
    Trozo los_dos;
    for (int empieza : {0, 1}) {
        Fin mitad = a[empieza], fin = b[mitad.dentro];
        los_dos[empieza] = {mitad.comas + fin.comas, fin.dentro};
    }
    return los_dos;
}
// endregion

int main() {
    const std::string texto = "Betelgeuse,\"roja, enorme\",0.5,Rigel,\"azul, muy caliente, joven\",0.1";
    const char* donde[] = {"fuera", "dentro"};
    std::vector<Trozo> trozos;
    std::size_t cada = texto.size() / 4 + 1;
    for (std::size_t i = 0; i < texto.size(); i += cada) {
        std::string trozo = texto.substr(i, cada);
        trozos.push_back(mirar(trozo));
        const Trozo& t = trozos.back();
        std::printf("[%s]\n", trozo.c_str());
        for (int entrada : {0, 1})
            std::printf("  si empieza %-7s %d y acaba %s\n", (donde[entrada] + std::string(",")).c_str(), t[entrada].comas,
                        donde[t[entrada].dentro]);
    }
    Trozo todo = juntar(juntar(trozos[0], trozos[1]), juntar(trozos[2], trozos[3]));
    std::printf("\ntodo junto, %d comas. De una vez, %d\n", todo[0].comas, recorrer(texto, false).comas);
}
