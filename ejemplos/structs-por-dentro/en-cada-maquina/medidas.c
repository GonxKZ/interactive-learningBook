#include <stddef.h>

struct como_salio { char a; double b; char c; };

// Solo datos, para leerlos en el ensamblador sin tener que ejecutar nada.
const unsigned char medidas[] = {
    sizeof(struct como_salio), sizeof(double), alignof(double),
    offsetof(struct como_salio, b), offsetof(struct como_salio, c),
};
