#include <pthread.h>
#include <stdio.h>

static long cuenta = 0;

static void *sumar(void *argumento) {
    (void)argumento;
    for (int i = 0; i < 100000; i++) {
        cuenta++;
    }
    return NULL;
}

int main(void) {
    pthread_t uno, otro;
    pthread_create(&uno, NULL, sumar, NULL);
    pthread_create(&otro, NULL, sumar, NULL);
    pthread_join(uno, NULL);
    pthread_join(otro, NULL);
    printf("cuenta: %ld\n", cuenta);
    return 0;
}
