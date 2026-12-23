#include "anillo.h"
#include "red.h"

enum { LEER = 0, ESCRIBIR = 1 };
static char trozo[CLIENTES][LARGO];
static int cliente[CLIENTES];

// region: servir
static void encargar(struct anillos *a, int cual, int que, int largo) {
    pedir(a, (Entrada){
                 .opcode = que == LEER ? IORING_OP_READ : IORING_OP_WRITE,
                 .fd = cliente[cual],
                 .addr = (unsigned long)trozo[cual],
                 .len = largo,
                 .user_data = cual * 2 + que,
             });
}

static void servir(struct anillos *a) {
    int nuevas = CLIENTES, quedan = CLIENTES;
    for (int i = 0; i < CLIENTES; i++) encargar(a, i, LEER, LARGO);
    while (quedan > 0) {
        entrar(a, nuevas, 1);
        nuevas = 0;
        for (Respuesta r; recoger(a, &r);) {
            int cual = r.user_data / 2, que = r.user_data % 2;
            if (r.res <= 0) { close(cliente[cual]), quedan--; continue; }
            if (que == LEER) encargar(a, cual, ESCRIBIR, r.res);
            else encargar(a, cual, LEER, LARGO);
            nuevas++;
        }
    }
}
// endregion

int main(void) {
    int puerta = abrir_puerta();
    for (int i = 0; i < CLIENTES; i++)
        cliente[i] = accept(puerta, nullptr, nullptr);
    struct anillos a = abrir(CLIENTES, 0);
    servir(&a);
}
