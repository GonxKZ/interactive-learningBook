#include <stdio.h>
#include <string.h>

struct jugador {
    char apodo[16];
    int puntos;
};

struct jugador equipo[] = {{"Ana", 12}, {"Eva", 7}};

// Si no está, devuelve nullptr.
struct jugador *buscar(const char *apodo) {
    for (int i = 0; i < 2; i++)
        if (strcmp(equipo[i].apodo, apodo) == 0)
            return &equipo[i];
    return nullptr;
}

int main(int argc, char *argv[]) {
    printf("%d puntos\n", buscar(argv[1])->puntos);
}
