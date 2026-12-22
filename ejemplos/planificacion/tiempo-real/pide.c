#include <sched.h>
#include <stdio.h>

int main(void) {
    struct sched_param p = {.sched_priority = 10};
    if (sched_setscheduler(0, SCHED_FIFO, &p) != 0) {
        perror("SCHED_FIFO");
        return 1;
    }
    puts("ya voy delante de todos");
    return 0;
}
