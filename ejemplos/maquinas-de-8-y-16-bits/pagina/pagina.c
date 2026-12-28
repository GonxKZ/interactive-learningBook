#include <stdio.h>
#include <string.h>

static int registro;     // la página que ha pedido el programa
static int en_pantalla;  // la que está leyendo el monitor

// Una vez por fotograma, el VGA se queda con lo que haya en el registro.
static void sincronismo(void) { en_pantalla = registro; }

int main(int argc, char *argv[]) {
    bool antes = argc > 1 && strcmp(argv[1], "antes") == 0;
    int pagina = 1;
    for (int fotograma = 0; fotograma < 4; fotograma++) {
        printf("se ve la %d y se dibuja en la %d%s\n", en_pantalla, pagina,
               en_pantalla == pagina ? "  <- a la vista" : "");
        if (antes) registro = pagina;
        sincronismo();
        if (!antes) registro = pagina;
        pagina = 1 - pagina;
    }
}
