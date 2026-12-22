#include <stdio.h>
#include <string.h>

struct ficha { char letra; double nota; };

static void ver(const struct ficha *f) {
    const unsigned char *bytes = (const unsigned char *)f;
    for (size_t i = 0; i < sizeof *f; i++) printf("%02x ", bytes[i]);
    printf("\n");
}

int main(void) {
    struct ficha una, otra;
    memset(&una, 0x11, sizeof una);    // lo que hubiera antes ahí
    memset(&otra, 0x22, sizeof otra);
    una.letra = otra.letra = 'A';
    una.nota = otra.nota = 7.5;

    bool campos = una.letra == otra.letra && una.nota == otra.nota;
    bool bytes = memcmp(&una, &otra, sizeof una) == 0;
    printf("campo a campo, %s\n", campos ? "iguales" : "distintas");
    printf("con memcmp, %s\n", bytes ? "iguales" : "distintas");
    ver(&una);
    ver(&otra);
}
