#include <stdio.h>

struct orden {
    char estado;
    char lee;
    char escribe;
    int mueve;
    char sigue;
};

struct orden tabla[] = {
    {'b', ' ', '0', 1, 'c'}, // escribe el primer 0
    {'c', ' ', ' ', 1, 'd'},
    {'d', ' ', '0', 1, 'e'}, // escribe el segundo
    {'e', ' ', ' ', 1, 'f'},
    {'f', ' ', '1', 1, 'g'}, // escribe el 1
    {'g', ' ', ' ', 1, 'b'},
};

enum { PASOS = 12 };

int main(void) {
    char cinta[PASOS + 1];
    for (int i = 0; i < PASOS; i++) {
        cinta[i] = ' ';
    }
    cinta[PASOS] = '\0';

    int cabeza = 0;
    char estado = 'b';
    for (int paso = 1; paso <= PASOS; paso++) {
        int i = 0;
        while (tabla[i].estado != estado || tabla[i].lee != cinta[cabeza]) {
            i++;
        }
        cinta[cabeza] = tabla[i].escribe;
        cabeza = cabeza + tabla[i].mueve;
        estado = tabla[i].sigue;
        printf("%2d |%s|\n", paso, cinta);
    }
    return 0;
}
