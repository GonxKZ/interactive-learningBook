#include "donde.h"

extern void *_GLOBAL_OFFSET_TABLE_[];

int main(void) {
    void **casilla = &_GLOBAL_OFFSET_TABLE_[3];
    donde("casilla", casilla);
    fflush(stdout);
    *casilla = *casilla;
    puts("he podido escribir");
}
