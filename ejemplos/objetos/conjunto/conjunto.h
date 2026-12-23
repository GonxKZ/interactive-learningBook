#include <stdbool.h>

/* Un conjunto de números. Lo que hay dentro no se dice aquí. */
typedef struct conjunto conjunto;

conjunto *conjunto_nuevo(void);
void conjunto_suelta(conjunto *c);
bool conjunto_mete(conjunto *c, int n);   /* falso si no ha podido */
bool conjunto_tiene(const conjunto *c, int n);
int conjunto_cuantos(const conjunto *c);
