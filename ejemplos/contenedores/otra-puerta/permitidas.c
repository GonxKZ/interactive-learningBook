#include <errno.h>
#include <linux/audit.h>
#include <linux/filter.h>
#include <linux/seccomp.h>
#include <stddef.h>
#include <stdio.h>
#include <sys/prctl.h>
#include <sys/syscall.h>
#include <unistd.h>

#define LEE(campo) \
    BPF_STMT(BPF_LD | BPF_W | BPF_ABS, offsetof(struct seccomp_data, campo))
#define SI_ES(valor, si, no) \
    BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, valor, si, no)
#define CONTESTA(que) BPF_STMT(BPF_RET | BPF_K, que)

// region: permitidas
// Si es esa llamada, la deja. Si no, sigue por la línea de después.
#define DEJA(cual) \
    SI_ES(SYS_##cual, 0, 1), CONTESTA(SECCOMP_RET_ALLOW)

static struct sock_filter reglas[] = {
    LEE(arch),
    SI_ES(AUDIT_ARCH_X86_64, 1, 0),
    CONTESTA(SECCOMP_RET_KILL_PROCESS),
    LEE(nr),
    DEJA(execve), DEJA(brk), DEJA(mmap), DEJA(munmap), DEJA(mprotect),
    DEJA(access), DEJA(openat), DEJA(read), DEJA(pread64), DEJA(fstat),
    DEJA(close), DEJA(arch_prctl), DEJA(set_tid_address),
    DEJA(set_robust_list), DEJA(rseq), DEJA(prlimit64), DEJA(getrandom),
    DEJA(write), DEJA(exit_group),
    CONTESTA(SECCOMP_RET_ERRNO | EPERM), // y a lo demás, que no
};
// endregion

int main(void) {
    // region: poner
    struct sock_fprog programa = {
        .len = sizeof reglas / sizeof reglas[0], .filter = reglas};
    prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0);
    prctl(PR_SET_SECCOMP, SECCOMP_MODE_FILTER, &programa);
    execl("./anillo", "anillo", nullptr);
    // endregion
}
