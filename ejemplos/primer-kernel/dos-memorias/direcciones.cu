#include <cstdio>

int main() {
    int aqui = 1;
    int* alli;
    cudaMalloc(&alli, sizeof(int));
    printf("en la CPU  %p\n", (void*)&aqui);
    printf("en la GPU  %p\n", (void*)alli);
    fflush(stdout);
    // region: leer
    printf("vale %d\n", *alli);
    // endregion
}
