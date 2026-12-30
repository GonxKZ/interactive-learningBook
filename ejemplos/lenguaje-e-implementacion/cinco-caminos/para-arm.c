/* Un programa sin biblioteca. Lo único que hace es acabar bien. */
void _start(void) {
#ifdef __aarch64__
  __asm__("mov x8, #93\nmov x0, #0\nsvc #0");
#else
  __asm__("mov $60, %eax\nxor %edi, %edi\nsyscall");
#endif
}
