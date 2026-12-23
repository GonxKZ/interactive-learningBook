#include <stdio.h>

int global[10];

int main(int argc, char *argv[]) {
    int local[10] = {};
    int i = 10 + (argc > 9);
    printf("%d\n", global[i]);
    printf("%d\n", local[i]);
}
