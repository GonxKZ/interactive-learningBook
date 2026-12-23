#include <cstdlib>
#include <cstring>
#include <print>
#include <string>

struct Carta {
    std::string texto;
};

void usar_un_rato() {
    char* nota = static_cast<char*>(std::malloc(sizeof(Carta)));
    std::strcpy(nota, "aquí hubo antes otra cosa");
    std::free(nota);
}

int main() {
    usar_un_rato();
#ifdef CON_NEW
    Carta* carta = new Carta;
#else
    Carta* carta = static_cast<Carta*>(std::malloc(sizeof(Carta)));
#endif
    std::println("hay sitio para una carta");
    carta->texto = "hola";
    std::println("{}", carta->texto);
}
