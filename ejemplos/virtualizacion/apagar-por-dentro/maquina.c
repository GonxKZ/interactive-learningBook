#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <linux/kvm.h>
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <unistd.h>

// region: invitado
static const unsigned char invitado[] = {
    0xfa,       // cli: apaga las interrupciones
    0xeb, 0xfe, // jmp: salta a sí misma, para siempre
};
// endregion

static void despertar(int senal) { (void)senal; }

int main(void) {
    // region: crear
    int kvm = open("/dev/kvm", O_RDWR);
    int maquina = ioctl(kvm, KVM_CREATE_VM, 0);
    unsigned char *ram = mmap(nullptr, 4096, PROT_READ | PROT_WRITE,
                              MAP_SHARED | MAP_ANONYMOUS, -1, 0);
    memcpy(ram, invitado, sizeof invitado);
    struct kvm_userspace_memory_region region = {
        .guest_phys_addr = 0,
        .memory_size = 4096,
        .userspace_addr = (unsigned long)ram,
    };
    ioctl(maquina, KVM_SET_USER_MEMORY_REGION, &region);
    int procesador = ioctl(maquina, KVM_CREATE_VCPU, 0);
    // endregion

    // region: registros
    struct kvm_sregs especiales;
    ioctl(procesador, KVM_GET_SREGS, &especiales);
    especiales.cs.base = 0;
    especiales.cs.selector = 0;
    ioctl(procesador, KVM_SET_SREGS, &especiales);
    struct kvm_regs registros = {.rip = 0, .rflags = 0x202};
    ioctl(procesador, KVM_SET_REGS, &registros);
    // endregion

    // region: soltar
    struct sigaction plan = {.sa_handler = despertar};
    sigaction(SIGALRM, &plan, nullptr);
    alarm(1);
    puts("suelto al invitado");
    if (ioctl(procesador, KVM_RUN, 0) < 0)
        printf("he vuelto: %s\n", strerror(errno));
    ioctl(procesador, KVM_GET_REGS, &registros);
    int puestas = registros.rflags >> 9 & 1;
    printf("va por la dirección %llu, con las interrupciones %s\n",
           registros.rip, puestas ? "puestas" : "apagadas");
    // endregion
}
