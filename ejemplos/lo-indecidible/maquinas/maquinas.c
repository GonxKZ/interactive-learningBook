#include <stdio.h>
#include <string.h>

// region: orden
struct orden {
    char estado;  // en este estado…
    char lee;     // …y leyendo esto (un espacio es una casilla en blanco),
    char escribe; // escribe esto,
    int mueve;    // se mueve una casilla, −1 a la izquierda o +1 a la derecha,
    char sigue;   // y pasa a este estado
};
// endregion

enum { SE_PARA = '.' };

// region: turing
struct orden turing[] = {
    {'b', ' ', '0', 1, 'c'},
    {'c', ' ', ' ', 1, 'e'},
    {'e', ' ', '1', 1, 'f'},
    {'f', ' ', ' ', 1, 'b'},
};
// endregion

// region: sumar-uno
struct orden sumar_uno[] = {
    {'a', '9', '0', -1, 'a'},
    {'a', '0', '1', -1, SE_PARA},
    {'a', '1', '2', -1, SE_PARA},
    {'a', '2', '3', -1, SE_PARA},
    {'a', '3', '4', -1, SE_PARA},
    {'a', '4', '5', -1, SE_PARA},
    {'a', '5', '6', -1, SE_PARA},
    {'a', '6', '7', -1, SE_PARA},
    {'a', '7', '8', -1, SE_PARA},
    {'a', '8', '9', -1, SE_PARA},
    {'a', ' ', '1', -1, SE_PARA},
};
// endregion

struct orden ida_y_vuelta[] = {
    {'a', ' ', ' ', 1, 'b'},
    {'b', ' ', ' ', -1, 'a'},
};

struct orden cuatro_estados[] = {
    {'a', ' ', '1', 1, 'b'},  {'a', '1', '1', -1, 'b'},
    {'b', ' ', '1', -1, 'a'}, {'b', '1', ' ', -1, 'c'},
    {'c', ' ', '1', 1, SE_PARA}, {'c', '1', '1', -1, 'd'},
    {'d', ' ', '1', 1, 'd'},  {'d', '1', ' ', 1, 'a'},
};

// region: cinco-estados
struct orden cinco_estados[] = {
    {'a', ' ', '1', 1, 'b'},
    {'a', '1', '1', -1, 'c'},
    {'b', ' ', '1', 1, 'c'},
    {'b', '1', '1', 1, 'b'},
    {'c', ' ', '1', 1, 'd'},
    {'c', '1', ' ', -1, 'e'},
    {'d', ' ', '1', -1, 'a'},
    {'d', '1', '1', -1, 'd'},
    {'e', ' ', '1', 1, SE_PARA},
    {'e', '1', ' ', -1, 'a'},
};
// endregion

enum { CASILLAS = 110000000 };
char cinta[CASILLAS];
char foto[CASILLAS]; // cómo estaba la cinta en un paso anterior
int desde;           // la primera casilla por la que ha pasado la cabeza
int hasta;           // la última

void ejecutar(const char *nombre, struct orden tabla[], const char *entrada, int limite) {
    memset(cinta, ' ', CASILLAS);
    memset(foto, ' ', CASILLAS);
    int largo = (int)strlen(entrada);
    desde = CASILLAS / 2;
    hasta = desde + (largo == 0 ? 0 : largo - 1);
    memcpy(&cinta[desde], entrada, strlen(entrada));

    char estado = tabla[0].estado;
    int cabeza = hasta;
    char estado_foto = SE_PARA;
    int cabeza_foto = 0;
    int paso_foto = 0;

    printf("%-18s", nombre);
    for (int paso = 0; paso < limite; paso++) {
        size_t usadas = (size_t)(hasta - desde + 1);
        if (estado == estado_foto && cabeza == cabeza_foto && memcmp(&cinta[desde], &foto[desde], usadas) == 0) {
            printf("no se para: en el paso %d está igual que en el %d\n", paso, paso_foto);
            return;
        }
        if (paso == 0 || paso == 2 * paso_foto + 1) { // en los pasos 0, 1, 3, 7, 15…
            memcpy(&foto[desde], &cinta[desde], usadas);
            estado_foto = estado;
            cabeza_foto = cabeza;
            paso_foto = paso;
        }

        // region: paso
        int i = 0;
        while (tabla[i].estado != estado || tabla[i].lee != cinta[cabeza]) {
            i++;
        }
        cinta[cabeza] = tabla[i].escribe;
        cabeza = cabeza + tabla[i].mueve;
        estado = tabla[i].sigue;
        // endregion

        if (cabeza < desde) {
            desde = cabeza;
        }
        if (cabeza > hasta) {
            hasta = cabeza;
        }
        if (estado == SE_PARA) {
            printf("se para en %d pasos", paso + 1);
            if (largo > 0) {
                printf(", y donde ponía %s pone %.*s", entrada, largo, &cinta[CASILLAS / 2]);
            }
            printf("\n");
            return;
        }
    }
    printf("no lo sé\n");
}

int main(void) {
    int limites[] = {1000, 50000000};
    for (int i = 0; i < 2; i++) {
        int limite = limites[i];
        printf("con %d pasos como mucho\n", limite);
        ejecutar("sumar uno", sumar_uno, "1299", limite);
        ejecutar("ida y vuelta", ida_y_vuelta, "", limite);
        ejecutar("la de Turing", turing, "", limite);
        ejecutar("cuatro estados", cuatro_estados, "", limite);
        ejecutar("cinco estados", cinco_estados, "", limite);
    }
    return 0;
}
