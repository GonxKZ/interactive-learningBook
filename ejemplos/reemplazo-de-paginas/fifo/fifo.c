#include <stdio.h>

// region: fallos
static int fallos_con(int marcos, const int pedidas[], int cuantas) {
    int marco[8] = {0}; // 0 es un marco vacío
    int siguiente = 0, fallos = 0;
    for (int i = 0; i < cuantas; i++) {
        int esta = 0;
        for (int m = 0; m < marcos; m++) {
            if (marco[m] == pedidas[i]) esta = 1;
        }
        if (!esta) {
            marco[siguiente] = pedidas[i]; // sale la que entró antes
            siguiente = (siguiente + 1) % marcos;
            fallos++;
        }
    }
    return fallos;
}
// endregion

int main(void) {
    int pedidas[] = {1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5};
    for (int marcos = 1; marcos <= 5; marcos++) {
        printf("%d marcos: %2d fallos\n", marcos, fallos_con(marcos, pedidas, 12));
    }
}
