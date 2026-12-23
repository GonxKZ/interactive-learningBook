#include <print>

void anotar(int const nota);
void anotar(int nota) { std::println("anotar {}", nota); }

void mirar(int const* nota) { std::println("solo mira {}", *nota); }
void mirar(int* nota) { std::println("cambia {}", ++*nota); }

int main() {
    int const fija = 7;
    int nota = fija;
    anotar(nota);
    mirar(&nota);
    mirar(&fija);
}
