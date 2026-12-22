#include "donde.h"

enum { CASILLAS = 10 };
extern void *_GLOBAL_OFFSET_TABLE_[];

static void copiar(void *copia[]) {
    for (int i = 0; i < CASILLAS; i++) copia[i] = _GLOBAL_OFFSET_TABLE_[i];
}

int main(void) {
    void *antes[CASILLAS], *despues[CASILLAS];
    int cambiadas = 0;
    copiar(antes);
    puts("primera llamada a puts");
    copiar(despues);
    for (int i = 0; i < CASILLAS; i++) {
        if (antes[i] == despues[i]) continue;
        donde("antes", antes[i]);
        donde("ahora", despues[i]);
        cambiadas++;
    }
    printf("casillas que han cambiado: %d\n", cambiadas);
}
