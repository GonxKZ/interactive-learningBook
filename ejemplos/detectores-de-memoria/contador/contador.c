#include <pthread.h>
#include <stdio.h>

int visitas = 0;

void *contar(void *) {
    for (int i = 0; i < 1000; i++)
        visitas++;
    return nullptr;
}

int main() {
    pthread_t a, b;
    pthread_create(&a, nullptr, contar, nullptr);
    pthread_create(&b, nullptr, contar, nullptr);
    pthread_join(a, nullptr);
    pthread_join(b, nullptr);
    printf("%d visitas\n", visitas);
}
