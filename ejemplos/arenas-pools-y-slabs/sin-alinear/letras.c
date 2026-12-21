#include <stddef.h>
#include <stdio.h>

// region: arena
static unsigned char zona[1024];
static size_t avance = 0;

static void *pedir(size_t n) {
    if (n > sizeof zona - avance) return nullptr;
    void *p = zona + avance;
    avance += n;
    return p;
}
// endregion

// region: uso
int main(void) {
    char *letras = pedir(5);
    double *peso = pedir(sizeof *peso);
    letras[0] = 'a';
    *peso = 2.5;
    printf("letras empieza en el byte %d y peso en el byte %d\n",
           (int)((unsigned char *)letras - zona), (int)((unsigned char *)peso - zona));
    printf("%c %.1f\n", letras[0], *peso);
}
// endregion
