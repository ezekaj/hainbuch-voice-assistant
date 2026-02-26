
import React, { useRef, useEffect } from 'react';

interface AudioVisualizerProps {
  isListening: boolean;
  isSpeaking: boolean;
  streamRef: React.RefObject<MediaStream | null>;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ isListening, isSpeaking, streamRef }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const analyserCtxRef = useRef<AudioContext | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);

  // Setup AnalyserNode when stream becomes available
  useEffect(() => {
    if (!isListening || !streamRef.current) {
      // Cleanup when disconnected
      if (analyserCtxRef.current && analyserCtxRef.current.state !== 'closed') {
        analyserCtxRef.current.close();
      }
      analyserRef.current = null;
      analyserCtxRef.current = null;
      dataArrayRef.current = null;
      return;
    }

    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.7;

    const source = ctx.createMediaStreamSource(streamRef.current);
    source.connect(analyser);

    analyserCtxRef.current = ctx;
    analyserRef.current = analyser;
    dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);

    return () => {
      if (ctx.state !== 'closed') ctx.close();
    };
  }, [isListening, streamRef.current]);

  // Canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let rotation = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const radius = 65;

      rotation += 0.008;

      // Read real frequency data if available
      let freqData: Uint8Array | null = null;
      let avgLevel = 0;

      if (analyserRef.current && dataArrayRef.current) {
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        freqData = dataArrayRef.current;
        for (let i = 0; i < freqData.length; i++) {
          avgLevel += freqData[i];
        }
        avgLevel = avgLevel / freqData.length / 255;
      }

      // Glow Effect
      if (isSpeaking || isListening) {
        const glowStrength = freqData ? avgLevel * 20 : Math.sin(Date.now() * 0.005) * 8;
        const glowRadius = radius + 40 + Math.abs(glowStrength);
        const gradient = ctx.createRadialGradient(centerX, centerY, radius, centerX, centerY, glowRadius);
        gradient.addColorStop(0, isSpeaking ? 'rgba(227, 6, 19, 0.1)' : 'rgba(100, 116, 139, 0.06)');
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Main Circle
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.04)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Frequency Bars
      if (isListening || isSpeaking) {
        const bars = 72;

        for (let i = 0; i < bars; i++) {
          const angle = (i / bars) * Math.PI * 2 + rotation;

          let h: number;
          if (freqData && !isSpeaking) {
            // Real microphone data — map frequency bins to bars
            const freqIndex = Math.floor((i / bars) * freqData.length);
            const freqValue = freqData[freqIndex] / 255;
            h = Math.max(2, 4 + freqValue * 28);
          } else if (isSpeaking) {
            // Sofia speaking — energetic animated pattern (no mic analyser for output)
            const bounce = Math.sin(Date.now() * 0.008 + i * 0.4) * 30;
            h = Math.max(2, 6 + bounce);
          } else {
            h = 2;
          }

          const x1 = centerX + Math.cos(angle) * radius;
          const y1 = centerY + Math.sin(angle) * radius;
          const x2 = centerX + Math.cos(angle) * (radius + h);
          const y2 = centerY + Math.sin(angle) * (radius + h);

          ctx.strokeStyle = isSpeaking ? '#E30613' : '#64748b';
          ctx.lineWidth = 2.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      // Core dot
      const coreSize = freqData ? 5 + avgLevel * 6 : (isListening || isSpeaking) ? 5 + Math.sin(Date.now() * 0.01) * 3 : 5;
      ctx.fillStyle = isSpeaking ? '#E30613' : (isListening ? '#64748b' : 'rgba(0, 0, 0, 0.05)');
      ctx.beginPath();
      ctx.arc(centerX, centerY, coreSize, 0, Math.PI * 2);
      ctx.fill();

      animationId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationId);
  }, [isListening, isSpeaking]);

  return (
    <div className="relative w-full h-40 sm:h-52 flex items-center justify-center">
      <canvas ref={canvasRef} width={400} height={400} className="w-48 h-48 sm:w-64 sm:h-64" />
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className={`text-[9px] font-black uppercase tracking-[0.6em] transition-all duration-700 ${isListening || isSpeaking ? 'opacity-0' : 'opacity-30 text-slate-500'}`}>
          Active
        </span>
        {isSpeaking && (
          <span className="text-[9px] font-black uppercase tracking-[0.4em] text-hainbuch-red animate-pulse">
            Sofia spricht
          </span>
        )}
      </div>
    </div>
  );
};

export default AudioVisualizer;
