#include <stdio.h>

struct particula;
extern int pasos_dados;
void avanza(struct particula *p, float dt);

int tres(struct particula *p) {
    avanza(p, 0.25f);
    printf("%d\n", pasos_dados);
    return 0;
}
