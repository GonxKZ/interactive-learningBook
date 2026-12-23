#include <fcntl.h>
#include <linux/kvm.h>
#include <stdio.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/mman.h>

static const unsigned char invitado[] = {
#embed "invitado.bin"
};

int main(void) {
    int kvm = open("/dev/kvm", O_RDWR);
    int maquina = ioctl(kvm, KVM_CREATE_VM, 0);
    unsigned char *ram = mmap(nullptr, 4096, PROT_READ | PROT_WRITE,
                              MAP_SHARED | MAP_ANONYMOUS, -1, 0);
    memcpy(ram, invitado, sizeof invitado);
    struct kvm_userspace_memory_region region = {
        .memory_size = 4096, .userspace_addr = (unsigned long)ram};
    ioctl(maquina, KVM_SET_USER_MEMORY_REGION, &region);
    int procesador = ioctl(maquina, KVM_CREATE_VCPU, 0);
    struct kvm_sregs especiales;
    ioctl(procesador, KVM_GET_SREGS, &especiales);
    especiales.cs.base = especiales.cs.selector = 0;
    ioctl(procesador, KVM_SET_SREGS, &especiales);
    struct kvm_regs registros = {.rflags = 2};
    ioctl(procesador, KVM_SET_REGS, &registros);

    // region: bucle
    struct kvm_run *salida = mmap(
        nullptr, (size_t)ioctl(kvm, KVM_GET_VCPU_MMAP_SIZE, 0),
        PROT_READ | PROT_WRITE, MAP_SHARED, procesador, 0);
    while (ioctl(procesador, KVM_RUN, 0) == 0) {
        if (salida->exit_reason == KVM_EXIT_IO) {
            unsigned char *dato =
                (unsigned char *)salida + salida->io.data_offset;
            if (salida->io.direction == KVM_EXIT_IO_OUT) {
                printf("escribe %d en el puerto %#x\n", *dato,
                       salida->io.port);
            } else {
                *dato = 0x62;
                printf("lee el puerto %#x y le contesto %#x\n",
                       salida->io.port, *dato);
            }
        } else if (salida->exit_reason == KVM_EXIT_HLT) {
            printf("se duerme, y se ha apuntado el año %x\n", ram[100]);
            break;
        }
    }
    // endregion
}
