// Una máquina x86-64 vacía, con el procesador ya en 64 bits y un programa
// cargado en la dirección 0x10000. La hacen casi igual los ejemplos de este
// capítulo que vienen después de «un reloj que miente».
#pragma once
#include <err.h>
#include <fcntl.h>
#include <linux/kvm.h>
#include <stdint.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/mman.h>

enum { PML4 = 0x1000, PDPT = 0xa000, PD = 0xb000, CODIGO = 0x10000 };

struct maquina {
    int vm, procesador;
    unsigned char *ram;
    struct kvm_run *salida;
};

static inline int pedir(int fd, unsigned long orden, void *dato) {
    int respuesta = ioctl(fd, orden, dato);
    if (respuesta < 0) err(1, "KVM");
    return respuesta;
}

static inline struct maquina arrancar(size_t bytes, const void *programa,
                                      size_t largo) {
    struct maquina m;
    int kvm = open("/dev/kvm", O_RDWR);
    if (kvm < 0) err(1, "/dev/kvm");
    m.vm = pedir(kvm, KVM_CREATE_VM, nullptr);
    m.ram = mmap(nullptr, bytes, PROT_READ | PROT_WRITE,
                 MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    struct kvm_userspace_memory_region region = {
        .memory_size = bytes, .userspace_addr = (uintptr_t)m.ram};
    pedir(m.vm, KVM_SET_USER_MEMORY_REGION, &region);
    m.procesador = pedir(m.vm, KVM_CREATE_VCPU, nullptr);
    // Al invitado se le dice que su procesador sabe lo mismo que el de aquí.
    struct {
        struct kvm_cpuid2 cabecera;
        struct kvm_cpuid_entry2 lista[256];
    } sabe = {.cabecera = {.nent = 256}};
    pedir(kvm, KVM_GET_SUPPORTED_CPUID, &sabe);
    pedir(m.procesador, KVM_SET_CPUID2, &sabe);
    m.salida = mmap(nullptr,
                    (size_t)pedir(kvm, KVM_GET_VCPU_MMAP_SIZE, nullptr),
                    PROT_READ | PROT_WRITE, MAP_SHARED, m.procesador, 0);

    // Un mapa en el que cada dirección lleva a sí misma: 512 páginas de
    // 2 MiB, el primer GiB. Son la PML4, la PDPT y la PD del invitado.
    *(uint64_t *)(m.ram + PML4) = PDPT | 3;
    *(uint64_t *)(m.ram + PDPT) = PD | 3;
    uint64_t *pd = (uint64_t *)(m.ram + PD);
    for (uint64_t i = 0; i < 512; i++) pd[i] = i << 21 | 0x83;
    memcpy(m.ram + CODIGO, programa, largo);

    struct kvm_sregs especiales;
    pedir(m.procesador, KVM_GET_SREGS, &especiales);
    struct kvm_segment codigo = {.limit = -1u, .selector = 8, .type = 11,
                                 .present = 1, .s = 1, .l = 1, .g = 1};
    struct kvm_segment datos = {.limit = -1u, .selector = 16, .type = 3,
                                .present = 1, .s = 1, .db = 1, .g = 1};
    especiales.cs = codigo;
    especiales.ds = especiales.es = especiales.ss = datos;
    especiales.cr3 = PML4;
    especiales.cr4 = 0x20;       // PAE: tablas con entradas de 64 bits
    especiales.cr0 = 0x80000011; // la paginación y el modo protegido
    especiales.efer = 0x500;     // el modo de 64 bits
    pedir(m.procesador, KVM_SET_SREGS, &especiales);
    struct kvm_regs registros = {.rip = CODIGO, .rsp = CODIGO,
                                 .rflags = 2};
    pedir(m.procesador, KVM_SET_REGS, &registros);
    return m;
}
