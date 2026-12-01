/** Original, quiet one-shot synthesis. No samples, tunes or system sounds. */
export type SoundCue = 'tap' | 'dismiss' | 'drawer-open' | 'drawer-close' | 'typewriter' | 'flyover' | 'wind';
export type SoundVoice = { stop: () => void };

// One short, seeded noise buffer per context: the drawer's slide and the
// tactile transient of a click both read from it.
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
    if (cue === 'typewriter') return typewriter(context, output, ended);
    if (cue === 'flyover') return flyover(context, output, ended);
    if (cue === 'wind') return wind(context, output, ended);
    const drawer = cue === 'drawer-open' || cue === 'drawer-close';
    const duration = drawer ? 0.24 : cue === 'tap' ? 0.03 : 0.045;
    const now = context.currentTime;
    const envelope = context.createGain();
    const nodes: AudioNode[] = [envelope];
    const sources: AudioScheduledSourceNode[] = [];
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(drawer ? 0.1 : 0.12, now + (drawer ? 0.025 : 0.002));
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    envelope.gain.setValueAtTime(0, now + duration + 0.005);
    envelope.connect(output);

    // Drawer: a soft, low bandpassed slide. Click: a brief, bright noise
    // transient (the keycap/trackpad contact) rather than a pitched beep.
    const noise = context.createBufferSource();
    noise.buffer = drawerNoise(context);
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(
        cue === 'drawer-open' ? 650 : cue === 'drawer-close' ? 480 : cue === 'tap' ? 3200 : 2100,
        now
    );
    filter.Q.value = drawer ? 0.65 : 1.1;
    const noiseGain = context.createGain();
    noiseGain.gain.value = drawer ? 1 : 0.9;
    noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(envelope);
    nodes.push(filter, noiseGain); sources.push(noise);
    // A low body resonance under the slide, or a small, muted thock under the click.
    const tone = context.createOscillator();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(drawer ? 130 : cue === 'tap' ? 340 : 260, now);
    tone.frequency.exponentialRampToValueAtTime(drawer ? 85 : cue === 'tap' ? 210 : 160, now + duration);
    const toneGain = context.createGain();
    toneGain.gain.value = drawer ? 0.18 : 0.35;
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

/**
 * A save-room typewriter: six mechanical key strikes with small, uneven
 * gaps, each a bright typebar clack over a low carriage thunk. Original
 * synthesis from the shared seeded noise; no recording.
 */
function typewriter(context: BaseAudioContext, output: AudioNode, ended: () => void): SoundVoice {
    const now = context.currentTime;
    const gaps = [0, 0.13, 0.24, 0.39, 0.5, 0.67];
    const nodes: AudioNode[] = [];
    const sources: AudioScheduledSourceNode[] = [];
    const bus = context.createGain();
    bus.gain.value = 0.85;
    bus.connect(output);
    nodes.push(bus);
    gaps.forEach((gap, i) => {
        const at = now + gap;
        const strike = context.createGain();
        strike.gain.setValueAtTime(0, at);
        strike.gain.linearRampToValueAtTime(0.16 - i * 0.008, at + 0.002);
        strike.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
        strike.connect(bus);
        const noise = context.createBufferSource();
        noise.buffer = drawerNoise(context);
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2600 + (i % 3) * 420;
        filter.Q.value = 1.4;
        noise.connect(filter); filter.connect(strike);
        const thunk = context.createOscillator();
        thunk.type = 'sine';
        thunk.frequency.setValueAtTime(180 - (i % 2) * 30, at);
        thunk.frequency.exponentialRampToValueAtTime(90, at + 0.045);
        const thunkGain = context.createGain();
        thunkGain.gain.value = 0.5;
        thunk.connect(thunkGain); thunkGain.connect(strike);
        nodes.push(strike, filter, thunkGain);
        sources.push(noise, thunk);
        noise.start(at, (i * 0.031) % 0.2); noise.stop(at + 0.06);
        thunk.start(at); thunk.stop(at + 0.06);
    });
    let finished = false;
    const cleanup = () => {
        if (finished) return;
        finished = true;
        sources.forEach(source => { source.onended = null; source.disconnect(); });
        nodes.forEach(node => node.disconnect());
        ended();
    };
    sources[sources.length - 1].onended = cleanup;
    return { stop: () => {
        if (finished) return;
        sources.forEach(source => { source.onended = null; try { source.stop(); } catch (_) { /* not started */ } });
        cleanup();
    } };
}

/**
 * A huge ship passing overhead: a deep, slow engine drone that swells in,
 * peaks and falls away with a gentle downward pitch (the passing), over a
 * low rumble of filtered noise. Original synthesis, seven seconds.
 */
function flyover(context: BaseAudioContext, output: AudioNode, ended: () => void): SoundVoice {
    const now = context.currentTime;
    const length = 7;
    const nodes: AudioNode[] = [];
    const sources: AudioScheduledSourceNode[] = [];
    const swell = context.createGain();
    swell.gain.setValueAtTime(0.0001, now);
    swell.gain.exponentialRampToValueAtTime(0.38, now + length * 0.48);
    swell.gain.exponentialRampToValueAtTime(0.0001, now + length);
    swell.connect(output);
    const tone = context.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.setValueAtTime(160, now);
    tone.frequency.linearRampToValueAtTime(420, now + length * 0.48);
    tone.frequency.linearRampToValueAtTime(140, now + length);
    tone.Q.value = 0.7;
    tone.connect(swell);
    nodes.push(swell, tone);
    // Two detuned engine tones, falling in pitch as it goes past
    for (const [base, detune, level] of [[46, 0, 0.5], [69, 7, 0.28]] as const) {
        const engine = context.createOscillator();
        engine.type = 'sawtooth';
        engine.frequency.setValueAtTime(base * 1.06, now);
        engine.frequency.linearRampToValueAtTime(base, now + length * 0.5);
        engine.frequency.linearRampToValueAtTime(base * 0.9, now + length);
        engine.detune.value = detune;
        const gain = context.createGain();
        gain.gain.value = level;
        engine.connect(gain); gain.connect(tone);
        nodes.push(gain); sources.push(engine);
    }
    // Rumble: the shared seeded noise, looped under a low band
    const rumble = context.createBufferSource();
    rumble.buffer = drawerNoise(context);
    rumble.loop = true;
    const band = context.createBiquadFilter();
    band.type = 'lowpass';
    band.frequency.value = 220;
    const rumbleGain = context.createGain();
    rumbleGain.gain.value = 0.9;
    rumble.connect(band); band.connect(rumbleGain); rumbleGain.connect(tone);
    nodes.push(band, rumbleGain); sources.push(rumble);

    let finished = false;
    const cleanup = () => {
        if (finished) return;
        finished = true;
        sources.forEach(source => { source.onended = null; source.disconnect(); });
        nodes.forEach(node => node.disconnect());
        ended();
    };
    sources.forEach(source => { source.start(now); source.stop(now + length + 0.05); });
    sources[0].onended = cleanup;
    return { stop: () => {
        if (finished) return;
        sources.forEach(source => { source.onended = null; try { source.stop(); } catch (_) { /* ended */ } });
        cleanup();
    } };
}

/**
 * A gust of wind (the falling leaves): looped seeded noise through a band
 * that sweeps up and back down while the level swells and fades. Original
 * synthesis, about three seconds.
 */
function wind(context: BaseAudioContext, output: AudioNode, ended: () => void): SoundVoice {
    const now = context.currentTime;
    const length = 3.2;
    const air = context.createBufferSource();
    air.buffer = drawerNoise(context);
    air.loop = true;
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.9;
    band.frequency.setValueAtTime(380, now);
    band.frequency.exponentialRampToValueAtTime(1300, now + length * 0.4);
    band.frequency.exponentialRampToValueAtTime(450, now + length);
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, now);
    level.gain.exponentialRampToValueAtTime(0.3, now + length * 0.35);
    level.gain.exponentialRampToValueAtTime(0.0001, now + length);
    air.connect(band); band.connect(level); level.connect(output);
    let finished = false;
    const cleanup = () => {
        if (finished) return;
        finished = true;
        air.onended = null;
        air.disconnect(); band.disconnect(); level.disconnect();
        ended();
    };
    air.onended = cleanup;
    air.start(now);
    air.stop(now + length + 0.05);
    return { stop: () => {
        if (finished) return;
        air.onended = null;
        try { air.stop(); } catch (_) { /* ended */ }
        cleanup();
    } };
}
