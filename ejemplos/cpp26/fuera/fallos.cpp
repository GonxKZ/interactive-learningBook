#include <cstdio>
#include <cstdlib>
#include <string>
#include <string_view>
#include <vector>

volatile std::size_t tres = 3;

// region: fallos
void fuera_del_vector() {
    std::vector<int> notas{7, 8, 9};
    std::printf("%d\n", notas[tres]);
}

void vector_que_crece() {
    std::vector<int> notas{7, 8, 9};
    const int& primera = notas[0];
    notas.push_back(10);
    std::printf("%d\n", primera);
}

std::string saludo(const char* a) { return std::string("buenas tardes a todos, ") + a; }
void texto_que_ya_no_esta() {
    std::string_view texto = saludo("Marta");
    for (const char letra : texto) std::putchar(letra);
}

void array_corriente() {
    int notas[]{7, 8, 9};
    std::printf("%d\n", notas[tres]);
}
// endregion

int main(int, char** palabras) {
    void (*const fallos[])(){fuera_del_vector, vector_que_crece, texto_que_ya_no_esta, array_corriente};
    fallos[std::atoi(palabras[1])]();
}
