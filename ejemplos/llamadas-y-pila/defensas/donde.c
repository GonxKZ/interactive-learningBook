#include <stdio.h>

int main(void) {
    int local = 0;
    printf("main %p   local %p\n", (void *)main, (void *)&local);
}
