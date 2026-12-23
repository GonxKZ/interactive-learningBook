#include <print>
#include <string>
#include <vector>

struct Circulo {
    int radio;
};
void dibujar(int n, int margen) { std::println("{:{}}{}", "", margen, n); }
void dibujar(std::string const& s, int margen) {
    std::println("{:{}}«{}»", "", margen, s);
}
void dibujar(Circulo c, int margen) {
    std::println("{:{}}círculo de {}", "", margen, c.radio);
}

#include "dibujable.hpp"

using Documento = std::vector<Dibujable>;
void dibujar(Documento const& doc, int margen) {
    std::println("{:{}}documento", "", margen);
    for (Dibujable const& d : doc) dibujar(d, margen + 2);
}

int main() {
    Documento doc;
    doc.push_back(7);
    doc.push_back(std::string("hola"));
    doc.push_back(Circulo{3});
    Documento copia = doc;
    copia[0] = std::string("otra cosa");
    doc.push_back(copia);
    dibujar(doc, 0);
}
