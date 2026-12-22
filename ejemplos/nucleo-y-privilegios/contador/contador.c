#include <stdio.h>
#include <sys/prctl.h>
#include <x86intrin.h> // de aquí sale __rdtsc

int main(void) {
    unsigned long long antes = __rdtsc();
    unsigned long long ahora = __rdtsc();
    if (ahora > antes) fprintf(stderr, "leo el contador de ciclos\n");
    prctl(PR_SET_TSC, PR_TSC_SIGSEGV); // una petición al sistema
    ahora = __rdtsc();
    fprintf(stderr, "lo leo otra vez\n");
}
