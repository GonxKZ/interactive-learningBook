#include <cstdio>
#include <fcntl.h>
#include <fstream>
#include <print>
#include <string>
#include <unistd.h>

class Descriptor {
public:
    explicit Descriptor(const char* ruta)
        : numero_{open(ruta, O_WRONLY | O_CREAT | O_TRUNC, 0644)} {}
    ~Descriptor() { close(numero_); }
    int numero() const { return numero_; }

private:
    int numero_;
};

// region: usar
void anunciar(Descriptor archivo) {
    std::println("escribo por el {}", archivo.numero());
}

void trabajar() {
    Descriptor notas{"notas.txt"};
    anunciar(notas);

    Descriptor diario{"diario.txt"};
    std::println("el diario es el {}", diario.numero());

    write(notas.numero(), "comprar pan\n", 12);
}
// endregion

void ensenar(const char* ruta) {
    std::ifstream archivo{ruta};
    std::string linea;
    std::getline(archivo, linea);
    std::println("{}: «{}»", ruta, linea);
}

int main() {
    trabajar();
    ensenar("notas.txt");
    ensenar("diario.txt");
}
