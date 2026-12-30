#include <stdio.h>

#ifdef PROMESA
int siguiente(void) [[unsequenced]];
#else
int siguiente(void);
#endif

int main(void) {
    printf("%d\n", siguiente() + siguiente());
}
