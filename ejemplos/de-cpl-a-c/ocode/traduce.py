import sys

# region: tablas
# {n} es el dato de la orden, {s} la primera casilla libre, {t} y {u} las dos últimas ocupadas.
X86 = {
    "ENTRY": ".globl {n}\n{n}:",
    "SAVE": "push %rbp\nsub $256, %rsp\nmov %rsp, %rbp\nmov %rdi, 24(%rbp)",
    "LN": "movq ${n}, {s}(%rbp)",
    "LP": "mov {n}(%rbp), %rax\nmov %rax, {s}(%rbp)",
    "SP": "mov {t}(%rbp), %rax\nmov %rax, {n}(%rbp)",
    "ADD": "mov {t}(%rbp), %rax\nadd %rax, {u}(%rbp)",
    "SUB": "mov {t}(%rbp), %rax\nsub %rax, {u}(%rbp)",
    "LAB": "{n}:",
    "JUMP": "jmp {n}",
    "JF": "cmpq $0, {t}(%rbp)\nje {n}",
    "FNRN": "mov {t}(%rbp), %rax\nadd $256, %rsp\npop %rbp\nret",
}
ARM = {
    "ENTRY": ".globl {n}\n{n}:",
    "SAVE": "sub sp, sp, #256\nstr x0, [sp, #24]",
    "LN": "mov x9, #{n}\nstr x9, [sp, #{s}]",
    "LP": "ldr x9, [sp, #{n}]\nstr x9, [sp, #{s}]",
    "SP": "ldr x9, [sp, #{t}]\nstr x9, [sp, #{n}]",
    "ADD": "ldp x9, x10, [sp, #{u}]\nadd x9, x9, x10\nstr x9, [sp, #{u}]",
    "SUB": "ldp x9, x10, [sp, #{u}]\nsub x9, x9, x10\nstr x9, [sp, #{u}]",
    "LAB": "{n}:",
    "JUMP": "b {n}",
    "JF": "ldr x9, [sp, #{t}]\ncbz x9, {n}",
    "FNRN": "ldr x0, [sp, #{t}]\nadd sp, sp, #256\nret",
}
# endregion

# region: traduce
CRECE = {"LN": 1, "LP": 1, "SP": -1, "ADD": -1, "SUB": -1, "JF": -1}

def traduce(ordenes, tabla):
    libre = 0
    for orden in ordenes:
        que, _, dato = orden.partition(" ")
        if que == "SAVE":
            libre = int(dato)
        if que in ("LP", "SP"):
            dato = 8 * int(dato)
        if que in tabla:
            yield tabla[que].format(n=dato, s=8 * libre, t=8 * (libre - 1), u=8 * (libre - 2))
        libre += CRECE.get(que, 0)
# endregion


archivo, maquina = sys.argv[1:]
print("\n".join(traduce(open(archivo).read().split("\n"), {"x86": X86, "arm": ARM}[maquina])))
if maquina == "x86":
    print('.section .note.GNU-stack,"",@progbits')
