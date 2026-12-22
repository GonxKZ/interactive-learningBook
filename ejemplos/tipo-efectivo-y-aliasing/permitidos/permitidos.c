#include <stdio.h>

struct ficha {
    float peso;
    int edad;
};

int con_signo(int *a, unsigned *b) {
    *a = 1;
    *b = 2;
    return *a;
}

int dentro(struct ficha *ficha, int *edad) {
    ficha->edad = 1;
    *edad = 2;
    return ficha->edad;
}

int main(void) {
    int x = 0;
    struct ficha ana = {60.5f, 30};
    printf("unsigned: %d\n", con_signo(&x, (unsigned *)&x));
    printf("dentro de la struct: %d\n", dentro(&ana, &ana.edad));
}
