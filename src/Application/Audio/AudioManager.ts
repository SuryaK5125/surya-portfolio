import { SoundCue, SoundVoice, synthesize } from './AudioSources';

const isGesture = (event?: Event) => !!event?.isTrusted &&
    ['click', 'mousedown', 'pointerdown', 'keydown', 'touchend'].indexOf(event.type) !== -1;
const isCue = (cue: unknown): cue is SoundCue =>
    ['tap', 'dismiss', 'drawer-open', 'drawer-close'].indexOf(cue as string) !== -1;

type SoundWindow = Window & { webkitAudioContext?: typeof AudioContext };
type ActivationNavigator = Navigator & { userActivation?: { isActive: boolean } };

/** One shared, opt-in audio context for the scene and its same-origin desktop. */
export default class AudioManager {
    private context?: AudioContext;
    private master?: GainNode;
    private muted = true;
    private generation = 0;
    private lastPlay = -Infinity;
    private voices = new Set<SoundVoice>();
    private drawerVoice?: SoundVoice;

    constructor() {
        // No context, buffers or nodes are created until Sound on is clicked.
        document.addEventListener('muteToggle', this.onToggle);
        document.addEventListener('sceneSound', this.onSceneSound);
        document.addEventListener('visibilitychange', this.onVisibility);
        window.addEventListener('message', this.onDesktopSound);
        window.addEventListener('pagehide', this.onPageHide);
    }

    private publish() {
        document.dispatchEvent(new CustomEvent('soundState', { detail: this.muted }));
    }

    private onToggle = (event: Event) => {
        const detail = (event as CustomEvent).detail;
        if (!detail || typeof detail.muted !== 'boolean') return;
        this.setMuted(detail.muted, detail.input);
    };

    private setMuted(muted: boolean, input?: Event) {
        if (!muted && !isGesture(input)) return;
        const generation = ++this.generation;
        this.muted = muted;
        this.silence();
        if (muted) { this.publish(); return; }
        try {
            if (!this.context) {
                const Context = window.AudioContext || (window as SoundWindow).webkitAudioContext;
                if (!Context) throw new Error('Web Audio unavailable');
                this.context = new Context();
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
                this.master!.gain.setValueAtTime(0.2, context.currentTime);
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
        if (detail && isCue(detail.cue) && isGesture(detail.input)) this.play(detail.cue);
    };

    private onDesktopSound = (event: MessageEvent) => {
        const screen = document.getElementById('computer-screen') as HTMLIFrameElement | null;
        if (!screen?.contentWindow || event.source !== screen.contentWindow || event.origin !== window.location.origin) return;
        const data = event.data;
        if (!data || data.type !== 'portfolio-sound' || (data.cue !== 'tap' && data.cue !== 'dismiss')) return;
        // Activation propagates from the same-origin iframe to its parent.
        // The sender additionally checks isTrusted on the original native click.
        const activation = (navigator as ActivationNavigator).userActivation;
        if (activation && !activation.isActive) return;
        this.play(data.cue);
    };

    private play(cue: SoundCue) {
        const context = this.context;
        // Drop cues while suspended; never queue effects to play after a resume.
        if (this.muted || document.hidden || !context || context.state !== 'running' || !this.master || this.master.gain.value === 0) return;
        if (context.currentTime - this.lastPlay < 0.06) return;
        this.lastPlay = context.currentTime;
        if (cue === 'drawer-open' || cue === 'drawer-close') this.drawerVoice?.stop();
        if (this.voices.size >= 4) this.voices.values().next().value?.stop();
        try {
            const voice = synthesize(context, this.master, cue, () => this.voices.delete(voice));
            this.voices.add(voice);
            if (cue === 'drawer-open' || cue === 'drawer-close') this.drawerVoice = voice;
        } catch (_) {
            // An audio failure must never interrupt a drawer or desktop action.
            this.muted = true; this.silence(); this.publish();
        }
    }

    private silence() {
        if (this.context && this.master) {
            this.master.gain.cancelScheduledValues(this.context.currentTime);
            this.master.gain.setValueAtTime(0, this.context.currentTime);
        }
        this.stopVoices();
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
    };
    private onPageHide = () => {
        // Reset on navigation/bfcache return; a restored page never starts sound.
        ++this.generation; this.muted = true; this.silence(); this.publish();
    };

    destroy() {
        ++this.generation; this.muted = true; this.silence();
        document.removeEventListener('muteToggle', this.onToggle);
        document.removeEventListener('sceneSound', this.onSceneSound);
        document.removeEventListener('visibilitychange', this.onVisibility);
        window.removeEventListener('message', this.onDesktopSound);
        window.removeEventListener('pagehide', this.onPageHide);
        this.master?.disconnect();
        if (this.context && this.context.state !== 'closed') this.context.close().catch(() => {});
    }
}
