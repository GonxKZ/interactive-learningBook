#pragma once

// region: audio
class Audio {
public:
    virtual ~Audio() = default;
    virtual void suena(int sonido) = 0;
};

class SinAudio final : public Audio {  // está y no hace nada
public:
    void suena(int) override {}
};
// endregion

// region: guia
class Guia {
public:
    static Audio& audio() { return *audio_; }
    static void registra(Audio* a) { audio_ = a != nullptr ? a : &nadie_; }

private:
    static inline SinAudio nadie_;
    static inline Audio* audio_ = &nadie_;
};
// endregion
