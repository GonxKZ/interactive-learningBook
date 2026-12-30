#include <print>

int main() {
    int distintas = 0, anterior = -1;
    for (int imagen = 0; imagen < 60; imagen++) {
        int paso = imagen * 35 / 60;  // los que han dado tiempo hasta ahora
        std::print("{}{}", paso, imagen % 20 == 19 ? "\n" : " ");
        if (paso != anterior) distintas++;
        anterior = paso;
    }
    std::println("{} imágenes distintas de 60", distintas);
}
