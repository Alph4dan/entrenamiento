import React, { memo, useEffect, useState } from 'react';
import { Pause, Play, Timer, XIcon } from './icons';

let sharedAudioCtx = null;

function playBeepSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  } catch (e) {
    // Ignorar si el navegador bloquea el audio
  }
}

function formatTimer(sec) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const RestTimer = memo(function RestTimer({ timer, inModal, soundEnabled, onClose, showToast }) {
  const [endTime, setEndTime] = useState(timer.endTime);
  const [restSecondsLeft, setRestSecondsLeft] = useState(timer.duration);
  const [restTotalSec, setRestTotalSec] = useState(timer.duration);
  const restRunning = endTime !== null;

  useEffect(() => {
    if (!restRunning) return;
    let timeout;
    function tick() {
      clearTimeout(timeout);
      const msLeft = endTime - Date.now();
      if (msLeft <= 0) {
        onClose();
        if (soundEnabled) playBeepSound();
        showToast('¡Descanso terminado! Siguiente serie');
        return;
      }
      const seconds = Math.ceil(msLeft / 1000);
      setRestSecondsLeft(seconds);
      // Despertar en el próximo cambio de segundo, incluso tras bloquear la pantalla.
      timeout = setTimeout(tick, msLeft - (seconds - 1) * 1000);
    }
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [endTime, restRunning, soundEnabled, onClose, showToast]);

  function addRestSeconds(delta) {
    setRestTotalSec(Math.max(restTotalSec, restSecondsLeft + delta));
    setRestSecondsLeft(restSecondsLeft + delta);
    if (restRunning) setEndTime(Math.max(Date.now(), endTime) + delta * 1000);
  }

  function toggleRestRunning() {
    setEndTime(restRunning ? null : Date.now() + restSecondsLeft * 1000);
  }

  return (
    <div
      className={`fixed ${
        inModal ? 'bottom-4' : 'bottom-24'
      } left-1/2 -translate-x-1/2 w-[calc(100%-1.75rem)] max-w-md z-[60] rounded-2xl bg-[#070b16]/92 backdrop-blur-2xl border border-blue-400/40 shadow-[0_16px_42px_rgba(37,99,235,0.42),inset_0_1px_0_rgba(255,255,255,0.18)] overflow-hidden nova-fade-in`}
    >
      <div className="p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full nova-orb flex items-center justify-center">
            <Timer className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider font-bold text-blue-200/70">Descanso</p>
            <p className="text-lg font-extrabold text-white leading-none tabular-nums mt-0.5">
              {formatTimer(restSecondsLeft)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => addRestSeconds(15)}
            className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-extrabold text-white active:scale-95 transition-all"
          >
            +15s
          </button>
          <button
            aria-label={restRunning ? 'Pausar descanso' : 'Reanudar descanso'}
            onClick={toggleRestRunning}
            className="p-2 rounded-xl nova-btn-primary active:scale-95 transition-all"
          >
            {restRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            aria-label="Cerrar descanso"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white active:scale-95 transition-all"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="h-1 w-full bg-white/10">
        <div
          className="h-full bg-gradient-to-r from-sky-400 via-blue-400 to-indigo-400 transition-all duration-300"
          style={{
            width: `${Math.min(100, Math.max(0, (restSecondsLeft / Math.max(1, restTotalSec)) * 100))}%`
          }}
        />
      </div>
    </div>
  );
});
