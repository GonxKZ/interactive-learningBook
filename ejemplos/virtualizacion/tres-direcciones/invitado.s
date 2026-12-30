    movabs $0x555555558010, %rbx
otra:
    incq (%rbx)          # suma uno a su variable
    hlt                  # y espera
    jmp otra
