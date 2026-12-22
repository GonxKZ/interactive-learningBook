#include <stdio.h>
#include <string.h>

struct ficha { char letra; double nota; };

[[gnu::noinline]] static void pedir_clave(void) {
    char clave[64];
    memset(clave, 'k', sizeof clave);  // como si alguien la escribiera
    fprintf(stderr, "clave de %zu letras\n", sizeof clave);
}

[[gnu::noinline]]
static void guardar(FILE *archivo, char letra, double nota) {
    struct ficha f;
    f.letra = letra;
    f.nota = nota;
    fwrite(&f, sizeof f, 1, archivo);
}

int main(void) {
    FILE *archivo = fopen("notas.dat", "wb");
    if (archivo == nullptr) return 1;
    pedir_clave();
    guardar(archivo, 'A', 7.5);
    fclose(archivo);
}
