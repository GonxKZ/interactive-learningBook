#include "anillo.h"

int main(void) {
    struct anillos a = abrir(4, 0); // 4 de envío y 8 de terminación
    unsigned n = 0;
    for (int tanda = 0; tanda < 3; tanda++) {
        for (int i = 0; i < 4; i++)
            pedir(&a, (Entrada){.opcode = IORING_OP_NOP, .user_data = ++n});
        entrar(&a, 4, 0);
    }
    printf("pedidas %u, en el anillo de terminación %u\n", n,
           *a.t_cola - *a.t_cabeza);
    bool lleno = *a.banderas & IORING_SQ_CQ_OVERFLOW;
    printf("aviso de desbordamiento: %s\n", lleno ? "sí" : "no");

    Respuesta r;
    int recogidas = 0;
    while (recoger(&a, &r)) recogidas++;
    printf("recojo %d", recogidas);
    entrar(&a, 0, 0); // ahora hay sitio
    while (recoger(&a, &r)) recogidas++;
    printf(", entro otra vez y ya son %d\n", recogidas);
}
