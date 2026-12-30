#include "anillo.h"

static void ver(const char *que, struct anillos *a) {
    dprintf(1, "%-16s envío %u-%u   terminación %u-%u\n", que, *a->cabeza,
            *a->cola, *a->t_cabeza, *a->t_cola);
}

int main(void) {
    struct anillos a = abrir(8, 0);
    ver("al empezar", &a);

    pedir(&a, (Entrada){
                  .opcode = IORING_OP_WRITE,
                  .fd = 1,
                  .addr = (unsigned long)"hola\n",
                  .len = 5,
                  .user_data = 2019,
              });
    ver("tras escribirla", &a);

    entrar(&a, 1, 1);
    ver("tras entrar", &a);

    Respuesta r;
    recoger(&a, &r);
    ver("tras recoger", &a);
    dprintf(1, "res = %d, user_data = %llu\n", r.res, r.user_data);
}
