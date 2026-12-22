#include <stdio.h>

struct fila {
    int estado; // q1, q2, q3 o q4
    int lee;    // S0 es la casilla en blanco, S1 un 0 y S2 un 1
    int escribe;
    char mueve; // R de right, a la derecha
    int sigue;
};

// La máquina del ejemplo I de Turing, con los nombres que le da en la página 241.
struct fila tabla[] = {
    {1, 0, 1, 'R', 2},
    {2, 0, 0, 'R', 3},
    {3, 0, 2, 'R', 4},
    {4, 0, 0, 'R', 1},
};

char texto[200];
int largo = 0;

void anotar(char letra) {
    texto[largo] = letra;
    largo = largo + 1;
}

// Una D y detrás tantas letras iguales como diga el número.
void codificar(char letra, int veces) {
    anotar('D');
    for (int i = 0; i < veces; i++) {
        anotar(letra);
    }
}

int main(void) {
    for (int i = 0; i < 4; i++) {
        codificar('A', tabla[i].estado);
        codificar('C', tabla[i].lee);
        codificar('C', tabla[i].escribe);
        anotar(tabla[i].mueve);
        codificar('A', tabla[i].sigue);
        anotar(';');
    }
    printf("%s\n", texto);

    // La A se cambia por un 1, la C por un 2… y el punto y coma por un 7.
    char letras[] = "ACDLRN;";
    for (int i = 0; i < largo; i++) {
        for (int j = 0; j < 7; j++) {
            if (texto[i] == letras[j]) {
                printf("%d", j + 1);
            }
        }
    }
    printf("\n%d cifras\n", largo);
    return 0;
}
