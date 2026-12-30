#include <print>

int main() {
    const char *origen = "Ada";
    char copia[4];
    char *destino = copia;

    while ((*destino++ = *origen++))
        std::println("copia {}, código {}", destino[-1], int(destino[-1]));
    std::println("copia un código {} y para", int(destino[-1]));
    std::println("en copia hay «{}», y destino ha avanzado {}", copia, destino - copia);
}
