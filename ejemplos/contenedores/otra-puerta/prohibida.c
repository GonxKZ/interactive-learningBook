#include <errno.h>
#include <linux/audit.h>
#include <linux/filter.h>
#include <linux/seccomp.h>
#include <stddef.h>
#include <stdio.h>
#include <sys/prctl.h>
#include <sys/syscall.h>
#include <unistd.h>

// region: reglas
#define LEE(campo) \
    BPF_STMT(BPF_LD | BPF_W | BPF_ABS, offsetof(struct seccomp_data, campo))
#define SI_ES(valor, si, no) \
    BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, valor, si, no)
#define CONTESTA(que) BPF_STMT(BPF_RET | BPF_K, que)

static struct sock_filter reglas[] = {
    LEE(arch),                       // 0
    SI_ES(AUDIT_ARCH_X86_64, 1, 0),  // 1: si es, salta una
    CONTESTA(SECCOMP_RET_KILL_PROCESS),
    LEE(nr),                         // 3
    SI_ES(SYS_socket, 0, 1),         // 4: si no es, salta una
    CONTESTA(SECCOMP_RET_ERRNO | EPERM),
    CONTESTA(SECCOMP_RET_ALLOW),     // 6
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
