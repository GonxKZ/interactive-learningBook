// Un malloc que falla cuando se le dice, para probar los caminos de error.
#include <stdlib.h>

extern int hasta_fallar;
void *pedir(size_t bytes);
