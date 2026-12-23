use std::sync::atomic::{AtomicBool, Ordering::*};

#[unsafe(no_mangle)]
pub fn echa(cerrado: &AtomicBool) {
    while cerrado.swap(true, Acquire) {}
}

#[unsafe(no_mangle)]
pub fn suelta(cerrado: &AtomicBool) {
    cerrado.store(false, Release);
}
