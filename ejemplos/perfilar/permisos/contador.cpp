#include <cerrno>
#include <cstdio>
#include <cstring>
#include <linux/perf_event.h>
#include <sys/ioctl.h>
#include <sys/syscall.h>
#include <unistd.h>

// region: pedir
int main() {
    perf_event_attr que = {};
    que.size = sizeof que;
    que.type = PERF_TYPE_HARDWARE;
    que.config = PERF_COUNT_HW_INSTRUCTIONS;
    que.exclude_kernel = 1;  // solo lo que ejecute el programa
    que.disabled = 1;
    int contador = syscall(SYS_perf_event_open, &que, 0, -1, -1, 0);
    if (contador < 0) {
        std::printf("perf_event_open: %s\n", std::strerror(errno));
        return 1;
    }
    ioctl(contador, PERF_EVENT_IOC_ENABLE, 0);
    for (int i = 0; i < 1'000'000; i++) asm volatile("");
    ioctl(contador, PERF_EVENT_IOC_DISABLE, 0);
    long instrucciones = 0;
    if (read(contador, &instrucciones, sizeof instrucciones) > 0)
        std::printf("%ld instrucciones\n", instrucciones);
}
// endregion
