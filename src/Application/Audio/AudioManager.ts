import { SoundCue, SoundVoice, synthesize, rainLoop, roomTone } from './AudioSources';

const isGesture = (event?: Event) => !!event?.isTrusted &&
    ['click', 'dblclick', 'mousedown', 'pointerdown', 'keydown', 'touchend'].indexOf(event.type) !== -1;
const isCue = (cue: unknown): cue is SoundCue =>
    ['tap', 'dismiss', 'drawer-open', 'drawer-close', 'typewriter', 'flyover', 'wind', 'engine', 'brew', 'hum', 'xp', 'drink'].indexOf(cue as string) !== -1;

type SoundWindow = Window & { webkitAudioContext?: typeof AudioContext };
type ActivationNavigator = Navigator & { userActivation?: { isActive: boolean } };

const GESTURES = ['pointerdown', 'keydown', 'touchend'];
/** Overall level: clearly audible on laptop speakers, still quiet UI feedback. */
const MASTER_GAIN = 0.55;
/**
 * Per-cue trims so every sound lands at a similar loudness. Measured as the
 * loudest 300 ms window of each cue rendered offline: feature cues aim for
 * about -26 dBFS, ambience (rain) a little below, UI taps stay quiet clicks.
 * The recordings themselves are also loudness-normalised (-20 LUFS).
 */
const TRIM: Partial<Record<SoundCue | 'rain' | 'room', number>> = {
    engine: 0.45,      // Porsche start-up recording (the synth fallback is scaled below)
    brew: 0.66,
    xp: 0.78,
    drink: 0.73,
    flyover: 0.54,
    typewriter: 1.6,
    wind: 1.6,
    hum: 1.26,
    rain: 0.75,
    room: 1,
};
/** The synthesised engine (used only until the recording loads) is far hotter than the rest. */
const SYNTH_ENGINE_TRIM = 0.26;

/**
 * One shared audio context for the scene and its same-origin desktop.
 * Sound is on by default: browsers only allow audio after a real user
 * gesture, so the context is created and resumed on the visitor's first
 * click, tap or key press (unless they muted first).
 */
export default class AudioManager {
    private context?: AudioContext;
    private master?: GainNode;
    private muted = true;
    private generation = 0;
    private lastPlay = -Infinity;
    private voices = new Set<SoundVoice>();
    private drawerVoice?: SoundVoice;
    /** Recorded cues, decoded once the context exists (synthesis covers them until then). */
    private samples = new Map<SoundCue, AudioBuffer>();
    /** Rain from the laptop's Weather app: plays while it rains and sound is on. */
    private raining = false;
    private rain?: SoundVoice;
    /** The room's own quiet ambience, while sound is on and the page is in view. */
    private room?: ReturnType<typeof roomTone>;
    /** The visitor's choice; on by default, off once they press Sound off. */
    private wanted = true;
    private armed = false;

    constructor() {
        // No context, buffers or nodes are created before the first real gesture.
        this.arm();
        document.addEventListener('muteToggle', this.onToggle);
        document.addEventListener('sceneSound', this.onSceneSound);
        document.addEventListener('visibilitychange', this.onVisibility);
        document.addEventListener('weatherChange', this.onWeather);
        window.addEventListener('message', this.onDesktopSound);
        window.addEventListener('pagehide', this.onPageHide);
        // Scene feedback: real button presses, and stepping into/out of the laptop
        document.addEventListener('click', this.onButtonClick, true);
        document.addEventListener('enterMonitor', this.onEnterMonitor);
        document.addEventListener('leftMonitor', this.onLeftMonitor);
    }

    private onButtonClick = (event: Event) => {
        if (!event.isTrusted || !(event.target instanceof Element)) return;
        const button = event.target.closest('button, [role="button"]') as HTMLButtonElement | null;
        if (!button || button.disabled) return;
        this.play('tap');
    };
    private onEnterMonitor = () => this.play('tap');
    private onLeftMonitor = () => this.play('dismiss');

    private publish() {
        document.dispatchEvent(new CustomEvent('soundState', { detail: this.muted }));
    }

    /** Waits for the first trusted gesture, then starts sound if still wanted. */
    private arm() {
        if (this.armed) return;
        this.armed = true;
        GESTURES.forEach(type => window.addEventListener(type, this.onFirstGesture, true));
    }
    private disarm() {
        if (!this.armed) return;
        this.armed = false;
        GESTURES.forEach(type => window.removeEventListener(type, this.onFirstGesture, true));
    }
    private onFirstGesture = (event: Event) => {
        if (!isGesture(event)) return;
        this.disarm();
        if (this.wanted) this.setMuted(false, event);
    };

    private onToggle = (event: Event) => {
        const detail = (event as CustomEvent).detail;
        if (!detail || typeof detail.muted !== 'boolean') return;
        this.setMuted(detail.muted, detail.input);
    };

    private setMuted(muted: boolean, input?: Event) {
        if (!muted && !isGesture(input)) return;
        this.wanted = !muted;
        this.disarm();
        const generation = ++this.generation;
        this.muted = muted;
        this.silence();
        if (muted) { this.publish(); return; }
        try {
            if (!this.context) {
                const Context = window.AudioContext || (window as SoundWindow).webkitAudioContext;
                if (!Context) throw new Error('Web Audio unavailable');
                this.context = new Context();
                this.loadSamples(this.context);
                this.master = this.context.createGain();
                this.master.gain.value = 0;
                this.master.connect(this.context.destination);
            }
            const context = this.context;
            // Called synchronously inside the toggle's real click/keyboard activation.
            const resumed = context.resume();
            this.publish();
            Promise.resolve(resumed).then(() => {
                if (generation !== this.generation || this.muted) return;
                if (context.state !== 'running') { this.muted = true; this.publish(); return; }
                this.master!.gain.setValueAtTime(MASTER_GAIN, context.currentTime);
                this.syncRain();
            }).catch(() => {
                if (generation !== this.generation) return;
                this.muted = true; this.silence(); this.publish();
            });
        } catch (_) {
            this.muted = true; this.silence(); this.publish();
        }
    }

    private onSceneSound = (event: Event) => {
        const detail = (event as CustomEvent).detail;
        if (!detail || !isCue(detail.cue)) return;
        // The passing ship may follow a hover rather than a click; it only plays
        // when sound is already on and the context is running (play() checks).
        const ambient = detail.ambient && detail.cue === 'flyover';
        if (isGesture(detail.input) || ambient) this.play(detail.cue);
    };

    private onDesktopSound = (event: MessageEvent) => {
        const screen = document.getElementById('computer-screen') as HTMLIFrameElement | null;
        if (!screen?.contentWindow || event.source !== screen.contentWindow || event.origin !== window.location.origin) return;
        const data = event.data;
        if (!data || data.type !== 'portfolio-sound' || (data.cue !== 'tap' && data.cue !== 'dismiss' && data.cue !== 'xp')) return;
        // Activation propagates from the same-origin iframe to its parent.
        // The sender additionally checks isTrusted on the original native click.
        const activation = (navigator as ActivationNavigator).userActivation;
        if (activation && !activation.isActive) return;
        // A first click inside the laptop also starts the default-on sound.
        // The click's user activation (checked above) allows resuming here.
        if (this.armed && this.wanted && activation?.isActive) {
            this.disarm();
            this.setMuted(false, { isTrusted: true, type: 'click' } as Event);
        }
        this.play(data.cue);
    };

    /** Recorded cues (Porsche start-up, coffee brew, Minecraft XP and drink); see ASSETS.md. */
    private loadSamples(context: AudioContext) {
        const files: [SoundCue, string][] = [['engine', 'sounds/porsche-start.mp3'], ['brew', 'sounds/coffee-brew.mp3'], ['xp', 'sounds/mc-xp.mp3'], ['drink', 'sounds/mc-drink.mp3']];
        // A missing fetch (old browser, test sandbox) must never stop sound itself
        if (typeof fetch !== 'function') return;
        for (const [cue, file] of files) {
            fetch(file)
                .then(response => response.arrayBuffer())
                .then(data => context.decodeAudioData(data))
                .then(buffer => { this.samples.set(cue, buffer); })
                .catch(() => { /* the synthesised cue stays in place */ });
        }
    }

    private playSample(context: AudioContext, output: AudioNode, buffer: AudioBuffer, trim: number): SoundVoice {
        const source = context.createBufferSource();
        source.buffer = buffer;
        const level = context.createGain();
        level.gain.value = 0.8 * trim;
        source.connect(level);
        level.connect(output);
        let finished = false;
        const voice: SoundVoice = {
            stop: () => {
                if (finished) return;
                finished = true;
                source.onended = null;
                try { source.stop(); } catch (_) { /* ended */ }
                source.disconnect(); level.disconnect();
                this.voices.delete(voice);
            },
        };
        source.onended = () => voice.stop();
        source.start();
        return voice;
    }

    private play(cue: SoundCue) {
        const context = this.context;
        // Drop cues while suspended; never queue effects to play after a resume.
        if (this.muted || document.hidden || !context || context.state !== 'running' || !this.master || this.master.gain.value === 0) return;
        if (context.currentTime - this.lastPlay < 0.06) return;
        this.lastPlay = context.currentTime;
        if (cue === 'drawer-open' || cue === 'drawer-close') this.drawerVoice?.stop();
        if (this.voices.size >= 4) this.voices.values().next().value?.stop();
        try {
            const sample = this.samples.get(cue);
            // Recording-only cues stay silent until their file has loaded
            if (!sample && (cue === 'brew' || cue === 'xp' || cue === 'drink')) return;
            const trim = TRIM[cue] ?? 1;
            let voice: SoundVoice;
            if (sample) {
                voice = this.playSample(context, this.master, sample, trim);
            } else {
                const level = context.createGain();
                level.gain.value = cue === 'engine' ? SYNTH_ENGINE_TRIM : trim;
                level.connect(this.master);
                const release = () => { this.voices.delete(voice); level.disconnect(); };
                const inner = synthesize(context, level, cue, release);
                voice = { stop: () => { inner.stop(); release(); } };
            }
            this.voices.add(voice);
            if (cue === 'drawer-open' || cue === 'drawer-close') this.drawerVoice = voice;
        } catch (_) {
            // An audio failure must never interrupt a drawer or desktop action.
            this.muted = true; this.silence(); this.publish();
        }
    }

    private onWeather = (event: Event) => {
        this.raining = (event as CustomEvent).detail === 'rain';
        this.syncRain();
    };

    /** Rain plays exactly when it is raining, sound is on and the page is in view; the room tone whenever sound is on. */
    private syncRain() {
        this.syncRoom();
        const context = this.context;
        const audible = this.raining && !this.muted && !document.hidden && !!context && context.state === 'running' && !!this.master;
        if (audible && !this.rain) {
            const level = (context as AudioContext).createGain();
            level.gain.value = TRIM.rain ?? 1;
            level.connect(this.master as GainNode);
            const loop = rainLoop(context as AudioContext, level);
            this.rain = { stop: () => { loop.stop(); level.disconnect(); } };
        }
        else if (!audible && this.rain) { this.rain.stop(); this.rain = undefined; }
    }

    private syncRoom() {
        const context = this.context;
        const audible = !this.muted && !document.hidden && !!context && context.state === 'running' && !!this.master;
        if (audible && !this.room) {
            const level = (context as AudioContext).createGain();
            level.gain.value = TRIM.room ?? 1;
            level.connect(this.master as GainNode);
            const tone = roomTone(context as AudioContext, level);
            // Stopped only when sound goes off or the tab is hidden: no tail to keep
            this.room = { setBirds: tone.setBirds, stop: () => { tone.stop(); level.disconnect(); } };
        }
        else if (!audible && this.room) { this.room.stop(); this.room = undefined; }
        // Rain covers the outside: the birds wait for it to stop
        this.room?.setBirds(!this.raining);
    }

    private silence() {
        if (this.context && this.master) {
            this.master.gain.cancelScheduledValues(this.context.currentTime);
            this.master.gain.setValueAtTime(0, this.context.currentTime);
        }
        this.stopVoices();
        this.rain?.stop();
        this.rain = undefined;
        this.room?.stop();
        this.room = undefined;
    }

    private stopVoices() {
        this.voices.forEach(voice => voice.stop());
        this.voices.clear(); this.drawerVoice = undefined;
        this.lastPlay = -Infinity;
    }

    private onVisibility = () => {
        // Preserve the visitor's choice across tab switches, without letting
        // an unfinished effect carry over or scheduling anything on return.
        if (document.hidden) this.stopVoices();
        this.syncRain();
    };
    private onPageHide = () => {
        // Silence on navigation; a restored page waits for a new gesture,
        // but keeps the visitor's on/off choice.
        ++this.generation; this.muted = true; this.silence();
        if (this.wanted) this.arm();
        document.dispatchEvent(new CustomEvent('soundState', { detail: !this.wanted }));
    };

    destroy() {
        ++this.generation; this.muted = true; this.silence(); this.disarm();
        document.removeEventListener('muteToggle', this.onToggle);
        document.removeEventListener('sceneSound', this.onSceneSound);
        document.removeEventListener('visibilitychange', this.onVisibility);
        document.removeEventListener('weatherChange', this.onWeather);
        window.removeEventListener('message', this.onDesktopSound);
        window.removeEventListener('pagehide', this.onPageHide);
        document.removeEventListener('click', this.onButtonClick, true);
        document.removeEventListener('enterMonitor', this.onEnterMonitor);
        document.removeEventListener('leftMonitor', this.onLeftMonitor);
        this.master?.disconnect();
        if (this.context && this.context.state !== 'closed') this.context.close().catch(() => {});
    }
}
