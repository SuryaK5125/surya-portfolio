/** Original, quiet one-shot synthesis. No samples, tunes or system sounds. */
export type SoundCue = 'tap' | 'dismiss' | 'drawer-open' | 'drawer-close' | 'typewriter' | 'flyover' | 'wind' | 'engine' | 'brew' | 'hum' | 'xp' | 'drink';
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
    if (cue === 'engine') return engine(context, output, ended);
    if (cue === 'hum') return hum(context, output, ended);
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
 * A gust through leaves (the falling leaves): a soft, airy breath under a
 * scatter of dry leaf ticks that thickens with the gust and thins as it
 * passes. Quiet by design. Original synthesis, about three seconds.
 */
function wind(context: BaseAudioContext, output: AudioNode, ended: () => void): SoundVoice {
    const now = context.currentTime;
    const length = 3.2;
    const nodes: AudioNode[] = [];
    const sources: AudioBufferSourceNode[] = [];
    const air = context.createBufferSource();
    air.buffer = drawerNoise(context);
    air.loop = true;
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.6;
    band.frequency.setValueAtTime(900, now);
    band.frequency.exponentialRampToValueAtTime(2400, now + length * 0.4);
    band.frequency.exponentialRampToValueAtTime(1100, now + length);
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, now);
    level.gain.exponentialRampToValueAtTime(0.055, now + length * 0.35);
    level.gain.exponentialRampToValueAtTime(0.0001, now + length);
    air.connect(band); band.connect(level); level.connect(output);
    nodes.push(band, level); sources.push(air);
    air.start(now);
    air.stop(now + length + 0.05);

    // Leaves: short, bright crackles, denser at the height of the gust
    const crackle = context.createBiquadFilter();
    crackle.type = 'highpass';
    crackle.frequency.value = 2600;
    crackle.connect(output);
    nodes.push(crackle);
    let seed = 97;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let t = 0.08; t < length - 0.2;) {
        const swell = Math.sin(Math.PI * t / length);
        const at = now + t;
        const duration = 0.008 + random() * 0.03;
        const tick = context.createBufferSource();
        tick.buffer = drawerNoise(context);
        const gain = context.createGain();
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.012 + 0.05 * swell * random(), at + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
        tick.connect(gain); gain.connect(crackle);
        tick.start(at, random() * 0.2, duration + 0.01);
        nodes.push(gain); sources.push(tick);
        t += 0.02 + (1 - swell) * 0.16 * random() + random() * 0.05;
    }
    return voice(sources, nodes, air, ended);
}

/** Cleanup shared by the multi-source cues: `owner` ends last and tidies up. */
function voice(sources: AudioBufferSourceNode[], nodes: AudioNode[], owner: AudioBufferSourceNode, ended: () => void): SoundVoice {
    let finished = false;
    const cleanup = () => {
        if (finished) return;
        finished = true;
        sources.forEach(source => { source.onended = null; source.disconnect(); });
        nodes.forEach(node => node.disconnect());
        ended();
    };
    owner.onended = cleanup;
    return { stop: () => {
        if (finished) return;
        sources.forEach(source => { source.onended = null; try { source.stop(); } catch (_) { /* ended */ } });
        cleanup();
    } };
}

/**
 * A flat-six starting up (the LEGO Porsche): the starter motor turns it over
 * a few times, it catches with a blip of revs, settles towards idle and fades.
 * Original synthesis: the engine is a pulse train at the firing rate (three
 * firings per turn of a flat six) through a resonant low-pass and a little
 * saturation, with filtered noise for the exhaust. About 3.4 seconds; no idle loop.
 */
function engine(context: BaseAudioContext, output: AudioNode, ended: () => void): SoundVoice {
    const now = context.currentTime;
    const nodes: AudioNode[] = [];
    const sources: AudioScheduledSourceNode[] = [];
    const master = context.createGain();
    master.gain.value = 0.32;
    master.connect(output);
    nodes.push(master);

    // Starter: a whirring motor, chugging as each cylinder compresses
    const starter = context.createOscillator();
    starter.type = 'sawtooth';
    starter.frequency.setValueAtTime(150, now);
    starter.frequency.linearRampToValueAtTime(190, now + 0.7);
    const starterBand = context.createBiquadFilter();
    starterBand.type = 'bandpass';
    starterBand.frequency.value = 900;
    starterBand.Q.value = 1.4;
    const starterLevel = context.createGain();
    starterLevel.gain.setValueAtTime(0, now);
    starterLevel.gain.linearRampToValueAtTime(0.16, now + 0.05);
    starterLevel.gain.setValueAtTime(0.16, now + 0.72);
    starterLevel.gain.exponentialRampToValueAtTime(0.0001, now + 0.86);
    const chug = context.createOscillator();
    chug.frequency.value = 7.5;
    const chugDepth = context.createGain();
    chugDepth.gain.value = 0.09;
    chug.connect(chugDepth); chugDepth.connect(starterLevel.gain);
    starter.connect(starterBand); starterBand.connect(starterLevel); starterLevel.connect(master);
    nodes.push(starterBand, starterLevel, chugDepth);
    sources.push(starter, chug);
    starter.start(now); starter.stop(now + 0.9);
    chug.start(now); chug.stop(now + 0.9);

    // Engine: firing pulses. rpm / 60 * 3 = firing rate for a flat six
    const catchAt = now + 0.68;
    const end = catchAt + 2.7;
    const firing = (rpm: number) => rpm / 60 * 3;
    const pulse = context.createOscillator();
    const real = new Float32Array(24), imag = new Float32Array(24);
    for (let k = 1; k < 24; k++) imag[k] = (k % 2 ? 1 : 0.55) / k; // a buzzy, uneven pulse
    pulse.setPeriodicWave(context.createPeriodicWave(real, imag));
    pulse.frequency.setValueAtTime(firing(600), catchAt);
    pulse.frequency.exponentialRampToValueAtTime(firing(2900), catchAt + 0.32); // the blip
    pulse.frequency.exponentialRampToValueAtTime(firing(1500), catchAt + 0.95);
    pulse.frequency.exponentialRampToValueAtTime(firing(950), catchAt + 1.9);
    pulse.frequency.linearRampToValueAtTime(firing(900), end);
    // A sub-harmonic: the off-beat of the two banks, for a rougher burble
    const rumble = context.createOscillator();
    rumble.type = 'triangle';
    rumble.frequency.setValueAtTime(firing(600) / 2, catchAt);
    rumble.frequency.exponentialRampToValueAtTime(firing(2900) / 2, catchAt + 0.32);
    rumble.frequency.exponentialRampToValueAtTime(firing(1500) / 2, catchAt + 0.95);
    rumble.frequency.exponentialRampToValueAtTime(firing(950) / 2, catchAt + 1.9);
    const tone = context.createBiquadFilter();
    tone.type = 'lowpass';
    tone.Q.value = 3.2;
    tone.frequency.setValueAtTime(380, catchAt);
    tone.frequency.exponentialRampToValueAtTime(1800, catchAt + 0.3);
    tone.frequency.exponentialRampToValueAtTime(520, catchAt + 1.6);
    const grit = context.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 2.4); }
    grit.curve = curve;
    const body = context.createGain();
    body.gain.setValueAtTime(0.0001, catchAt);
    body.gain.exponentialRampToValueAtTime(0.75, catchAt + 0.08);
    body.gain.setValueAtTime(0.75, catchAt + 0.4);
    body.gain.exponentialRampToValueAtTime(0.42, catchAt + 1.3);
    body.gain.setValueAtTime(0.42, end - 1.0);
    body.gain.exponentialRampToValueAtTime(0.0001, end);
    const rumbleLevel = context.createGain();
    rumbleLevel.gain.value = 0.45;
    pulse.connect(tone); rumble.connect(rumbleLevel); rumbleLevel.connect(tone);
    tone.connect(grit); grit.connect(body); body.connect(master);
    nodes.push(tone, grit, body, rumbleLevel);
    sources.push(pulse, rumble);
    pulse.start(catchAt); pulse.stop(end + 0.05);
    rumble.start(catchAt); rumble.stop(end + 0.05);

    // Exhaust breath over the top
    const air = context.createBufferSource();
    air.buffer = drawerNoise(context);
    air.loop = true;
    const pipe = context.createBiquadFilter();
    pipe.type = 'bandpass';
    pipe.Q.value = 0.8;
    pipe.frequency.setValueAtTime(500, catchAt);
    pipe.frequency.exponentialRampToValueAtTime(1600, catchAt + 0.3);
    pipe.frequency.exponentialRampToValueAtTime(600, catchAt + 1.5);
    const breath = context.createGain();
    breath.gain.setValueAtTime(0.0001, catchAt);
    breath.gain.exponentialRampToValueAtTime(0.22, catchAt + 0.1);
    breath.gain.exponentialRampToValueAtTime(0.06, catchAt + 1.4);
    breath.gain.exponentialRampToValueAtTime(0.0001, end);
    air.connect(pipe); pipe.connect(breath); breath.connect(master);
    nodes.push(pipe, breath);
    sources.push(air);
    air.start(catchAt); air.stop(end + 0.05);

    let finished = false;
    const cleanup = () => {
        if (finished) return;
        finished = true;
        sources.forEach(source => { source.onended = null; source.disconnect(); });
        nodes.forEach(node => node.disconnect());
        ended();
    };
    air.onended = cleanup;
    return { stop: () => {
        if (finished) return;
        sources.forEach(source => { source.onended = null; try { source.stop(); } catch (_) { /* ended */ } });
        cleanup();
    } };
}

/**
 * The kyber crystal waking: a low, slightly detuned hum that swells and
 * fades, with a faint glassy shimmer on top. Original synthesis, about 2.6 s.
 */
function hum(context: BaseAudioContext, output: AudioNode, ended: () => void): SoundVoice {
    const now = context.currentTime;
    const length = 2.6;
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, now);
    level.gain.exponentialRampToValueAtTime(0.09, now + 0.7);
    level.gain.exponentialRampToValueAtTime(0.0001, now + length);
    level.connect(output);
    const nodes: AudioNode[] = [level];
    const sources: AudioScheduledSourceNode[] = [];
    for (const [frequency, gain, type] of [[110, 0.6, 'sine'], [110.9, 0.5, 'sine'], [165.2, 0.25, 'triangle'], [880, 0.05, 'sine'], [1318.5, 0.03, 'sine']] as [number, number, OscillatorType][]) {
        const osc = context.createOscillator();
        osc.type = type;
        osc.frequency.value = frequency;
        const g = context.createGain();
        g.gain.value = gain;
        osc.connect(g); g.connect(level);
        osc.start(now); osc.stop(now + length + 0.05);
        nodes.push(g); sources.push(osc);
    }
    let finished = false;
    const cleanup = () => {
        if (finished) return;
        finished = true;
        sources.forEach(source => { source.onended = null; source.disconnect(); });
        nodes.forEach(node => node.disconnect());
        ended();
    };
    sources[0].onended = cleanup;
    return { stop: () => {
        if (finished) return;
        sources.forEach(source => { source.onended = null; try { source.stop(); } catch (_) { /* ended */ } });
        cleanup();
    } };
}

/**
 * Rain on the window, for as long as it rains: a soft hiss of drops, a low
 * wash under it and the odd closer drip, all from seeded noise. Fades in over
 * two seconds and out over one when stopped. Original synthesis.
 */
export function rainLoop(context: BaseAudioContext, output: AudioNode): SoundVoice {
    const now = context.currentTime;
    // A longer noise bed than the short UI buffer, so the loop never audibly repeats
    const length = Math.ceil(context.sampleRate * 3.1);
    const bed = context.createBuffer(1, length, context.sampleRate);
    const samples = bed.getChannelData(0);
    let seed = 977;
    let brown = 0;
    for (let i = 0; i < length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const white = (seed / 4294967296) * 2 - 1;
        brown = (brown + white * 0.04) * 0.995;
        samples[i] = white * 0.7 + brown * 2.2;
    }
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, now);
    level.gain.exponentialRampToValueAtTime(1, now + 2);
    level.connect(output);
    const nodes: AudioNode[] = [level];
    const sources: AudioBufferSourceNode[] = [];
    const layer = (rate: number, type: BiquadFilterType, frequency: number, q: number, gain: number) => {
        const source = context.createBufferSource();
        source.buffer = bed;
        source.loop = true;
        source.playbackRate.value = rate;
        const filter = context.createBiquadFilter();
        filter.type = type;
        filter.frequency.value = frequency;
        filter.Q.value = q;
        const g = context.createGain();
        g.gain.value = gain;
        source.connect(filter); filter.connect(g); g.connect(level);
        source.start(now);
        nodes.push(filter, g); sources.push(source);
    };
    layer(1, 'bandpass', 3200, 0.5, 0.05); // the hiss of many drops
    layer(0.83, 'lowpass', 380, 0.7, 0.05); // the wash beneath
    // Closer drips on the glass, at irregular moments
    const drips = context.createBiquadFilter();
    drips.type = 'bandpass';
    drips.frequency.value = 2400;
    drips.Q.value = 1.6;
    drips.connect(level);
    nodes.push(drips);
    let alive = true;
    const drip = () => {
        if (!alive) return;
        const at = context.currentTime + 0.02;
        const source = context.createBufferSource();
        source.buffer = bed;
        const g = context.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.012 + Math.random() * 0.03, at + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.04 + Math.random() * 0.05);
        source.connect(g); g.connect(drips);
        source.start(at, Math.random() * 3, 0.1);
        source.onended = () => { source.disconnect(); g.disconnect(); };
        timer = window.setTimeout(drip, 60 + Math.random() * 260);
    };
    let timer = window.setTimeout(drip, 400);
    return {
        stop: () => {
            if (!alive) return;
            alive = false;
            window.clearTimeout(timer);
            const at = context.currentTime;
            level.gain.cancelScheduledValues(at);
            level.gain.setValueAtTime(Math.max(0.0001, level.gain.value), at);
            level.gain.exponentialRampToValueAtTime(0.0001, at + 1);
            window.setTimeout(() => {
                sources.forEach(source => { try { source.stop(); } catch (_) { /* ended */ } source.disconnect(); });
                nodes.forEach(node => node.disconnect());
            }, 1100);
        },
    };
}

/**
 * The room's own quiet sound, made here rather than recorded: a low hum of
 * a building at rest, a faint hiss of air at the window, and now and then a
 * bird some way off outside. Very soft; it sits under every other cue.
 * `setBirds(false)` lets the rain take over the outside.
 */
export function roomTone(context: BaseAudioContext, output: AudioNode): SoundVoice & { setBirds: (on: boolean) => void } {
    const now = context.currentTime;
    const length = Math.ceil(context.sampleRate * 4.3);
    const bed = context.createBuffer(1, length, context.sampleRate);
    const samples = bed.getChannelData(0);
    let seed = 4093;
    let brown = 0;
    for (let i = 0; i < length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const white = (seed / 4294967296) * 2 - 1;
        brown = (brown + white * 0.03) * 0.997;
        samples[i] = white * 0.35 + brown * 3;
    }
    // A slow fade in, so the room arrives rather than switches on
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, now);
    level.gain.exponentialRampToValueAtTime(1, now + 3.5);
    level.connect(output);
    const nodes: AudioNode[] = [level];
    const sources: (AudioBufferSourceNode | OscillatorNode)[] = [];
    const layer = (rate: number, type: BiquadFilterType, frequency: number, q: number, gain: number) => {
        const source = context.createBufferSource();
        source.buffer = bed;
        source.loop = true;
        source.playbackRate.value = rate;
        const filter = context.createBiquadFilter();
        filter.type = type;
        filter.frequency.value = frequency;
        filter.Q.value = q;
        const g = context.createGain();
        g.gain.value = gain;
        source.connect(filter); filter.connect(g); g.connect(level);
        source.start(now, Math.random() * 4);
        nodes.push(filter, g); sources.push(source);
        return g;
    };
    layer(0.9, 'lowpass', 170, 0.6, 0.012); // the building's low hum
    const air = layer(1.07, 'bandpass', 950, 0.35, 0.006); // air at the window
    // The air rises and falls over half a minute, as a draught does
    const sway = context.createOscillator();
    sway.frequency.value = 0.035;
    const depth = context.createGain();
    depth.gain.value = 0.003;
    sway.connect(depth); depth.connect(air.gain);
    sway.start(now);
    nodes.push(depth); sources.push(sway);

    // Distant birds: a short phrase of chirps every so often, off to one side
    const outside = context.createBiquadFilter();
    outside.type = 'lowpass';
    outside.frequency.value = 5200;
    outside.connect(level);
    nodes.push(outside);
    let birds = true;
    let alive = true;
    const chirp = (at: number, pitch: number, length: number, gain: number, pan: number) => {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(pitch * 0.82, at);
        osc.frequency.exponentialRampToValueAtTime(pitch * 1.18, at + length * 0.45);
        osc.frequency.exponentialRampToValueAtTime(pitch * 0.9, at + length);
        const g = context.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(gain, at + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, at + length);
        let tail: AudioNode = g;
        osc.connect(g);
        if (typeof (context as AudioContext).createStereoPanner === 'function') {
            const panner = (context as AudioContext).createStereoPanner();
            panner.pan.value = pan;
            g.connect(panner);
            tail = panner;
        }
        tail.connect(outside);
        osc.start(at);
        osc.stop(at + length + 0.02);
        osc.onended = () => { osc.disconnect(); g.disconnect(); if (tail !== g) tail.disconnect(); };
    };
    const phrase = () => {
        if (!alive) return;
        if (birds) {
            const at = context.currentTime + 0.05;
            const pitch = 2600 + Math.random() * 1500;
            const pan = (Math.random() * 2 - 1) * 0.7;
            const gain = 0.006 + Math.random() * 0.008;
            const count = 2 + Math.floor(Math.random() * 4);
            let t = at;
            for (let i = 0; i < count; i++) {
                const length = 0.06 + Math.random() * 0.09;
                chirp(t, pitch * (1 + (Math.random() - 0.5) * 0.12), length, gain * (0.7 + Math.random() * 0.3), pan);
                t += length + 0.05 + Math.random() * 0.12;
            }
        }
        timer = window.setTimeout(phrase, 7000 + Math.random() * 14000);
    };
    let timer = window.setTimeout(phrase, 4000 + Math.random() * 4000);
    return {
        setBirds: (on: boolean) => { birds = on; },
        stop: () => {
            if (!alive) return;
            alive = false;
            window.clearTimeout(timer);
            const at = context.currentTime;
            level.gain.cancelScheduledValues(at);
            level.gain.setValueAtTime(Math.max(0.0001, level.gain.value), at);
            level.gain.exponentialRampToValueAtTime(0.0001, at + 0.8);
            window.setTimeout(() => {
                sources.forEach(source => { try { source.stop(); } catch (_) { /* ended */ } source.disconnect(); });
                nodes.forEach(node => node.disconnect());
            }, 900);
        },
    };
}
