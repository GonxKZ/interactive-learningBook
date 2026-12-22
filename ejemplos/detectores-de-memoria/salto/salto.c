#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char *argv[]) {
    int i = atoi(argv[1]);
    char *a = malloc(100);
    char *b = malloc(100);
    strcpy(b, "abracadabra");
    printf("b empieza %td bytes después de a\n", b - a);
    fflush(stdout);
    a[i] = 'X';
    puts(b);
    free(b);
    free(a);
}
