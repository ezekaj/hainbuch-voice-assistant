
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { HAINBUCH_SYSTEM_INSTRUCTION, Icons } from './constants';
import { ConnectionStatus, Transcription, GroundingLink } from './types';
import { encode, decode, decodeAudioData, createBlob } from './utils/audioUtils';
import AudioVisualizer from './components/AudioVisualizer';
import ServiceCalendar from './components/ServiceCalendar';
import ServiceHub from './components/ServiceHub';

const App: React.FC = () => {
  const [status, setStatus] = useState<ConnectionStatus>(ConnectionStatus.IDLE);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);
  const isTransitioning = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sessionPromiseRef = useRef<Promise<any> | null>(null);

  const startAssistant = async () => {
    if (isTransitioning.current || status !== ConnectionStatus.IDLE) return;
    isTransitioning.current = true;

    try {
      setError(null);
      setStatus(ConnectionStatus.CONNECTING);

      // Connection Timeout: 10 Sekunden
      timeoutRef.current = setTimeout(() => {
        if (status === ConnectionStatus.CONNECTING) {
          setError('Verbindungs-Timeout — bitte Netzwerk prüfen.');
          stopAssistant();
        }
      }, 10000);

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000,
          channelCount: 1,
        }
      });
      streamRef.current = stream;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          tools: [{ googleSearch: {} }],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: HAINBUCH_SYSTEM_INSTRUCTION,
        },
        callbacks: {
          onopen: () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            setStatus(ConnectionStatus.CONNECTED);
            const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);

            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromiseRef.current?.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
              setIsSpeaking(true);
              const ctx = outputAudioContextRef.current!;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);

              const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);

              source.addEventListener('ended', () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) setIsSpeaking(false);
              });

              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => { try { s.stop(); } catch(e) {} });
              sourcesRef.current.clear();
              const ctx = outputAudioContextRef.current;
              nextStartTimeRef.current = ctx ? ctx.currentTime : 0;
              setIsSpeaking(false);
            }
          },
          onerror: (e) => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            setError('Verbindung unterbrochen.');
            setStatus(ConnectionStatus.ERROR);
            isTransitioning.current = false;
          },
          onclose: () => {
            setStatus(ConnectionStatus.CLOSED);
            setIsSpeaking(false);
            isTransitioning.current = false;
          },
        },
      });

      sessionPromiseRef.current = sessionPromise;

    } catch (err: any) {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setError('System konnte nicht gestartet werden.');
      setStatus(ConnectionStatus.ERROR);
    } finally {
      isTransitioning.current = false;
    }
  };

  const stopAssistant = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    // Alle laufenden Audio-Sources stoppen und aufräumen
    sourcesRef.current.forEach(source => {
      source.onended = null;
      try { source.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();

    // Mikrofon-Stream explizit stoppen (LED geht aus)
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;

    // Session schließen
    sessionPromiseRef.current?.then(s => s.close());
    sessionPromiseRef.current = null;

    // AudioContexts sicher schließen
    if (inputAudioContextRef.current?.state !== 'closed') {
      inputAudioContextRef.current?.close();
    }
    if (outputAudioContextRef.current?.state !== 'closed') {
      outputAudioContextRef.current?.close();
    }
    inputAudioContextRef.current = null;
    outputAudioContextRef.current = null;

    nextStartTimeRef.current = 0;
    setStatus(ConnectionStatus.IDLE);
    setIsSpeaking(false);
    isTransitioning.current = false;
  };

  return (
    <div className="min-h-screen flex flex-col selection:bg-red-500/10">
      {/* Navigation */}
      <header className="glass sticky top-0 z-[100] px-4 sm:px-8 py-4 sm:py-5 border-b border-hainbuch-border">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <div className="flex items-center">
            <div className="flex items-center gap-3 sm:gap-4 group cursor-pointer" onClick={() => window.location.reload()}>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-hainbuch-red rounded-lg flex items-center justify-center font-black text-white text-xl sm:text-2xl shadow-lg shadow-red-500/20 group-hover:scale-105 transition-transform">H</div>
              <div className="flex flex-col">
                <span className="text-base sm:text-xl font-black tracking-tighter text-hainbuch-dark uppercase leading-none mb-1">HAINBUCH</span>
                <span className="text-[8px] sm:text-[9px] uppercase tracking-[0.3em] sm:tracking-[0.4em] text-hainbuch-red font-black">Spannende Technik</span>
              </div>
            </div>
          </div>

          <div className="flex items-center">
            <div className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest flex items-center gap-2 border transition-all ${status === ConnectionStatus.CONNECTED ? 'border-hainbuch-red/50 text-hainbuch-red bg-hainbuch-red/5' : 'border-hainbuch-border text-slate-400 bg-white/50'}`}>
              <div className={`w-2 h-2 rounded-full ${status === ConnectionStatus.CONNECTED ? 'bg-hainbuch-red animate-pulse' : 'bg-slate-300'}`}></div>
              <span className="hidden sm:inline">{status === ConnectionStatus.CONNECTED ? 'Sofia Aktiv' : 'System bereit'}</span>
              <span className="sm:hidden">{status === ConnectionStatus.CONNECTED ? 'Aktiv' : 'Bereit'}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10 flex flex-col lg:grid lg:grid-cols-[1fr_420px] gap-6 sm:gap-8 lg:gap-12">

        {/* Left Section: Information Hub */}
        <div className="flex flex-col gap-6 sm:gap-8 lg:gap-12">
          {/* Main Interaction Area */}
          <div className="bg-white rounded-[2rem] sm:rounded-[3rem] lg:rounded-[4rem] p-6 sm:p-10 lg:p-20 relative overflow-hidden flex flex-col items-center justify-center shadow-[0_20px_40px_-10px_rgba(0,0,0,0.06)] sm:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.08)] border border-hainbuch-border">
            <div className="absolute top-0 left-0 w-full h-1 sm:h-1.5 bg-hainbuch-red shimmer opacity-60"></div>

            <div className="relative z-10 w-full max-w-2xl flex flex-col items-center text-center">
              <div className="mb-6 sm:mb-8 lg:mb-12">
                <div className="inline-block px-4 sm:px-5 py-1.5 sm:py-2 rounded-xl bg-hainbuch-red/5 border border-hainbuch-red/10 text-[9px] sm:text-[10px] font-black text-hainbuch-red uppercase tracking-[0.3em] sm:tracking-[0.4em] mb-6 sm:mb-10">
                  Live Informationssystem
                </div>
                <h2 className="text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-black text-hainbuch-dark mb-4 sm:mb-6 lg:mb-8 leading-[1.1] tracking-tight">
                  Ihre Hilfe für <br />
                  <span className="text-hainbuch-red italic">Optimierung.</span>
                </h2>
                <p className="text-slate-500 text-sm sm:text-lg lg:text-xl font-light leading-relaxed max-w-lg mx-auto">
                  Fragen Sie Sofia nach technischen Details oder wie wir Ihre Produktion verbessern können.
                </p>
              </div>

              <div className="w-full max-w-sm mb-6 sm:mb-8 lg:mb-12">
                <AudioVisualizer isListening={status === ConnectionStatus.CONNECTED} isSpeaking={isSpeaking} streamRef={streamRef} />
              </div>

              <div className="w-full max-w-xs flex flex-col gap-4 sm:gap-5">
                {error && (
                  <div className="bg-red-50 text-hainbuch-red px-4 sm:px-6 py-3 sm:py-4 rounded-2xl text-[10px] sm:text-[11px] font-bold uppercase tracking-widest flex items-center justify-center gap-3 border border-red-100 mb-3 sm:mb-4 animate-bounce">
                    <Icons.Info /> {error}
                  </div>
                )}

                {status === ConnectionStatus.CONNECTED ? (
                  <button
                    onClick={stopAssistant}
                    className="w-full min-h-[52px] sm:min-h-[56px] bg-hainbuch-dark hover:bg-black text-white py-5 sm:py-7 rounded-[1.5rem] sm:rounded-[2rem] font-black text-xs uppercase tracking-[0.3em] sm:tracking-[0.4em] flex items-center justify-center gap-3 transition-all shadow-xl active:scale-95"
                  >
                    <Icons.MicOff />
                    Info-Kanal beenden
                  </button>
                ) : (
                  <button
                    onClick={startAssistant}
                    disabled={status === ConnectionStatus.CONNECTING}
                    className={`w-full group relative transition-all active:scale-95 ${status === ConnectionStatus.CONNECTING ? 'opacity-50' : ''}`}
                  >
                    <div className="absolute -inset-1 bg-hainbuch-red blur-2xl opacity-10 group-hover:opacity-20 rounded-[2rem]"></div>
                    <div className="relative min-h-[52px] sm:min-h-[56px] bg-hainbuch-red hover:bg-[#c30511] text-white py-5 sm:py-7 rounded-[1.5rem] sm:rounded-[2rem] font-black text-xs uppercase tracking-[0.3em] sm:tracking-[0.4em] flex items-center justify-center gap-3 transition-all shadow-lg shadow-red-500/30">
                      {status === ConnectionStatus.CONNECTING ? (
                        <>
                          <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                          Initialisierung...
                        </>
                      ) : (
                        <>
                          <Icons.Mic />
                          Sofia kontaktieren
                        </>
                      )}
                    </div>
                  </button>
                )}

                <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mt-3 sm:mt-4">
                  Ein Service von HAINBUCH spannende Technik
                </p>
              </div>
            </div>
          </div>

          {/* Service & Improvements Hub */}
          <ServiceHub />
        </div>

        {/* Right Column: Side Info & Calendar */}
        <div className="flex flex-col h-full gap-6 sm:gap-8">
          <ServiceCalendar />

          <div className="bg-slate-50 rounded-[2rem] sm:rounded-[3rem] p-6 sm:p-10 border border-hainbuch-border flex flex-col gap-6 sm:gap-8 shadow-sm">
            <div className="flex items-center gap-3">
              <Icons.TrendingUp />
              <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-hainbuch-dark">Quick Info: Optimierung</h4>
            </div>
            <div className="space-y-4">
              {[
                { label: 'Rüstzeit-Ersparnis', val: 'Bis zu 80%' },
                { label: 'Prozess-Sicherheit', val: 'Durch iQ-Sensorik' },
                { label: 'Langlebigkeit', val: 'Regelmäßiger Service' }
              ].map(stat => (
                <div key={stat.label} className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">{stat.label}</span>
                  <span className="text-[11px] font-black text-hainbuch-red">{stat.val}</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed font-medium italic">
              "Wer nicht besser werden will, hat aufgehört, gut zu sein."
            </p>
          </div>

          <div className="mt-auto bg-hainbuch-dark p-6 sm:p-10 rounded-[2rem] sm:rounded-[3rem] text-white flex flex-col gap-5 sm:gap-6 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-hainbuch-red/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700"></div>
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-hainbuch-red flex items-center justify-center shadow-lg shadow-red-500/20">
              <Icons.User />
            </div>
            <div className="space-y-2">
              <h5 className="font-black text-sm uppercase tracking-widest">Technischer Support</h5>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                Unsere Spezialisten unterstützen Sie bei der Auswahl der optimalen Spannlösung.
              </p>
            </div>
            <button className="min-h-[44px] bg-white/5 hover:bg-white/10 border border-white/10 text-white py-3 sm:py-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
              Direktkontakt anfordern
            </button>
          </div>
        </div>
      </main>

      <footer className="bg-white py-8 sm:py-12 px-4 sm:px-12 border-t border-hainbuch-border flex flex-col items-center gap-4 sm:gap-8 mt-8 sm:mt-12 md:flex-row md:justify-between">
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-8">
          <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] sm:tracking-[0.4em] text-slate-400">HAINBUCH GMBH - MARBACH</span>
          <div className="h-4 w-px bg-slate-200 hidden md:block"></div>
          <p className="text-[9px] sm:text-[10px] font-medium text-slate-500 uppercase tracking-wider sm:tracking-widest">
            Präzision in jeder Dimension &copy; {new Date().getFullYear()}
          </p>
        </div>
        <div className="flex gap-6 sm:gap-10 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] sm:tracking-[0.4em] text-slate-400">
          <a href="#" className="hover:text-hainbuch-red transition-colors">Impressum</a>
          <a href="#" className="hover:text-hainbuch-red transition-colors">Datenschutz</a>
          <a href="#" className="hover:text-hainbuch-red transition-colors">Kontakt</a>
        </div>
      </footer>
    </div>
  );
};

export default App;
