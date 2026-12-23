#include <stdio.h>
#include <stdlib.h>

int main(void) {
    printf("puts en %p, exit en %p, a %td bytes\n", (void *)puts,
           (void *)exit, (char *)puts - (char *)exit);
}
