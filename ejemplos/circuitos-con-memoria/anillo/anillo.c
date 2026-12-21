#include <stdio.h>

void vueltas(int inversores, int cable[]) {
    for (int paso = 0; paso < 8; paso++) {
        for (int i = 0; i < inversores; i++)
            printf("%d", cable[i]);
        printf(" ");
        int ultimo = cable[inversores - 1];
        for (int i = inversores - 1; i > 0; i--)
            cable[i] = !cable[i - 1];
        cable[0] = !ultimo;
    }
    printf("\n");
}

int main(void) {
    int uno[] = {0};
    int dos[] = {0, 1};
    int dos_del_reves[] = {1, 0};
    int tres[] = {0, 1, 0};
    vueltas(1, uno);
    vueltas(2, dos);
    vueltas(2, dos_del_reves);
    vueltas(3, tres);
    return 0;
}
