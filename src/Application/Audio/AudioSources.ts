/** Original, quiet one-shot synthesis. No samples, tunes or system sounds. */
export type SoundCue = 'tap' | 'dismiss' | 'drawer-open' | 'drawer-close';
export type SoundVoice = { stop: () => void };

// A short, seeded noise buffer is reused only for the drawer's soft slide.
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
function drawerNoise(context: BaseAudioContext) {
    let buffer = noiseBuffers.get(context);
    if (!buffer) {
        buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.26), context.sampleRate);
        const samples = buffer.getChannelData(0);
        let seed = 731;
        for (let i = 0; i < samples.length; i++) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            samples[i] = (seed / 4294967296) * 2 - 1;
        }
        noiseBuffers.set(context, buffer);
    }
    return buffer;
}

export function synthesize(context: BaseAudioContext, output: AudioNode, cue: SoundCue, ended: () => void): SoundVoice {
    const drawer = cue === 'drawer-open' || cue === 'drawer-close';
    const duration = drawer ? 0.24 : 0.035;
    const now = context.currentTime;
    const envelope = context.createGain();
    const nodes: AudioNode[] = [envelope];
    const sources: AudioScheduledSourceNode[] = [];
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(drawer ? 0.1 : 0.13, now + (drawer ? 0.025 : 0.003));
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    envelope.gain.setValueAtTime(0, now + duration + 0.005);
    envelope.connect(output);

    if (drawer) {
        const noise = context.createBufferSource();
        noise.buffer = drawerNoise(context);
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(cue === 'drawer-open' ? 650 : 480, now);
        filter.Q.value = 0.65;
        noise.connect(filter); filter.connect(envelope);
        nodes.push(filter); sources.push(noise);
    }
    // A low body resonance under the slide, or a dry, short laptop keycap tick.
    const tone = context.createOscillator();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(drawer ? 130 : cue === 'tap' ? 620 : 390, now);
    tone.frequency.exponentialRampToValueAtTime(drawer ? 85 : cue === 'tap' ? 420 : 260, now + duration);
    const toneGain = context.createGain();
    toneGain.gain.value = drawer ? 0.18 : 0.65;
    tone.connect(toneGain); toneGain.connect(envelope);
    nodes.push(toneGain); sources.push(tone);

    let finished = false;
    const cleanup = () => {
        if (finished) return;
        finished = true;
        sources.forEach(source => { source.onended = null; source.disconnect(); });
        nodes.forEach(node => node.disconnect());
        ended();
    };
    // All sources end together; the oscillator owns cleanup.
    tone.onended = cleanup;
    sources.forEach(source => { source.start(now); source.stop(now + duration + 0.01); });
    return { stop: () => {
        if (finished) return;
        sources.forEach(source => { source.onended = null; source.stop(); });
        cleanup();
    } };
}
