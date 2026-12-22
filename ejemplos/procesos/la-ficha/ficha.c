// La ficha de un proceso en xv6: kernel/proc.h, tal como está en el repositorio del MIT, con lo
// justo de otros archivos para que compile sola. Los comentarios en inglés son de sus autores.
// Copyright (c) 2006-2024 Frans Kaashoek, Robert Morris, Russ Cox, MIT. Ver LICENSE-xv6.txt.
#include <stdint.h>
#include <stdio.h>

typedef uint64_t uint64;
typedef uint64 *pagetable_t;
struct spinlock { unsigned locked; char *name; struct cpu *cpu; };
struct context { uint64 ra, sp, s[12]; };

// region: ficha
#define NOFILE 16  // open files per process

enum procstate { UNUSED, USED, SLEEPING, RUNNABLE, RUNNING, ZOMBIE };

// Per-process state
struct proc {
  struct spinlock lock;

  // p->lock must be held when using these:
  enum procstate state; // Process state
  void *chan;           // If non-zero, sleeping on chan
  int killed;           // If non-zero, have been killed
  int xstate;           // Exit status to be returned to parent's wait
  int pid;              // Process ID

  // wait_lock must be held when using this:
  struct proc *parent; // Parent process

  // these are private to the process, so p->lock need not be held.
  uint64 kstack;               // Virtual address of kernel stack
  uint64 sz;                   // Size of process memory (bytes)
  pagetable_t pagetable;       // User page table
  struct trapframe *trapframe; // data page for trampoline.S
  struct context context;      // swtch() here to run process
  struct file *ofile[NOFILE];  // Open files
  struct inode *cwd;           // Current directory
  char name[16];               // Process name (debugging)
};
// endregion

int main(void) {
    printf("en xv6, %zu bytes\n", sizeof(struct proc));
    return 0;
}
