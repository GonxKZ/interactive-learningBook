#include "asignador.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// Reparte un terreno pequeño y lo pinta después de cada cosa. Sirve para comprobar que la simulación del
// libro hace lo mismo que el asignador de C.
//   ./repartir                       sesenta cosas al azar con cada política
//   ./repartir 1 496 a=230 b=24 -a   una política, los bytes del terreno y lo que se quiera hacer

static char *bloques[26];

static void hacer(const char *que) {
    char rotulo[32];
    if (que[0] == '-') {
        liberar(bloques[que[1] - 'a']);
        bloques[que[1] - 'a'] = nullptr;
        snprintf(rotulo, sizeof rotulo, "%s |", que);
    } else {
        char *p = pedir(strtoul(que + 2, nullptr, 10));
        bloques[que[0] - 'a'] = p;
        snprintf(rotulo, sizeof rotulo, "%s%s |", que, p == nullptr ? " no" : "");
    }
    pintar(rotulo);
}

int main(int argc, char **argv) {
    if (argc > 2) {
        iniciar(strtoul(argv[2], nullptr, 10), (enum politica)atoi(argv[1]));
        for (int i = 3; i < argc; i++) hacer(argv[i]);
        return 0;
    }
    for (enum politica cual = PRIMERO; cual < CUANTAS; cual++) {
        printf("política %d\n", (int)cual);
        iniciar(1024, cual);
        memset(bloques, 0, sizeof bloques);
        for (int i = 0; i < 60; i++) {
            char que[16];
            int letra = (int)(random() % 12);
            if (bloques[letra] != nullptr) snprintf(que, sizeof que, "-%c", 'a' + letra);
            else snprintf(que, sizeof que, "%c=%ld", 'a' + letra, random() % 200);
            hacer(que);
        }
    }
}
